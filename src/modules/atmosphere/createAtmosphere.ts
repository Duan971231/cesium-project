import {
  Cartesian3,
  PostProcessStage,
  PostProcessStageComposite,
  type Scene,
  SceneMode,
} from 'cesium'

import type { Context } from '../wind/gpu/engine'

import shader from './atmosphere.glsl?raw'
import flareShader from './flare.glsl?raw'
import multipleShader from './multiple.glsl?raw'
import { opticalDepthTable } from './opticalDepth'
import solar from './solar.glsl?raw'
import visibilityShader from './visibility.glsl?raw'

export const defaults = {
  density: 1,
  haze: 1,
  aerial: 0.7,
  exposure: 1,
  multiple: 1,
  catalog: 1,
  stars: 1,
  flare: 0,
  gain: 1,
  saturation: 1,
  dither: 0,
}
export type AtmosphereOptions = typeof defaults
const cloudTextures = new WeakMap<Scene, string>()
const refreshFlare = new WeakMap<Scene, () => void>()

// The cloud stage is recreated on quality changes. Keep the lens pass last.
export function setCloudTexture(scene: Scene, name?: string) {
  if (name) cloudTextures.set(scene, name)
  else cloudTextures.delete(scene)
  refreshFlare.get(scene)?.()
}

const physicalScenes = new WeakSet<Scene>()
export function hasAtmosphere(scene: Scene) {
  return physicalScenes.has(scene) || scene.skyAtmosphere?.show !== false
}

// Register before any cloud layer so that sky and ground are shaded behind it.
// Cesium skips disabled stages. No table is generated until the first activation.
export function createAtmosphere(scene: Scene) {
  const { context } = scene as Scene & {
    context: Context & { defaultTexture: unknown; uniformState: { globeDepthTexture?: unknown } }
  }
  const { globe, skyAtmosphere: sky, fog } = scene
  const original = {
    sky: sky?.show,
    ground: globe.showGroundAtmosphere,
    fog: fog.renderable,
    sun: scene.sun?.show,
    lighting: globe.enableLighting,
  }
  const r = scene.ellipsoid.radii
  let visible = true
  let physical = false
  let destroyed = false
  let prepared = false
  const settings = { ...defaults }
  const nativeSky = scene.skyBox
  let catalog: typeof scene.skyBox
  let loading: Promise<void> | undefined
  function syncStars() {
    if (destroyed || scene.isDestroyed() || !nativeSky?.show) return
    if (!stage.enabled || !settings.catalog) {
      if (catalog && scene.skyBox === catalog) scene.skyBox = nativeSky
      return
    }
    if (scene.skyBox !== nativeSky) return
    if (catalog) {
      scene.skyBox = catalog
      return
    }
    loading ??= import('./stars/catalog')
      .then(({ CatalogSky }) => {
        if (destroyed || scene.isDestroyed() || !stage.enabled || !settings.catalog) return
        if (scene.skyBox !== nativeSky) return
        catalog = new CatalogSky(context)
        scene.skyBox = catalog
        scene.requestRender()
      })
      .catch((error: unknown) => console.warn('星表加载失败，保留原天空盒。', error))
      .finally(() => {
        loading = undefined
      })
  }
  const shared = {
    u_radius: r.x / 1000,
    u_scale: new Cartesian3(1, r.x / r.y, r.x / r.z),
    u_density: () => settings.density,
    u_haze: () => settings.haze,
    u_globe: () => Boolean(scene.globe?.show),
    u_hasGlobeDepth: () => Boolean(context.uniformState.globeDepthTexture),
    u_globeDepth: () => context.uniformState.globeDepthTexture ?? context.defaultTexture,
  }
  const scattering = new PostProcessStage({
    textureScale: 1 / 32,
    fragmentShader: solar + '\n' + multipleShader,
    uniforms: { ...shared, u_multiple: () => settings.multiple },
  })
  const skyStage = new PostProcessStage({
    fragmentShader: solar + '\n' + shader,
    uniforms: {
      ...shared,
      u_diffuse: scattering.name,
      u_multiple: () => settings.multiple,
      u_sun: original.sun ? 1 : 0,
      u_stars: () => settings.stars,
      u_exposure: () => settings.exposure,
      u_aerial: () => settings.aerial,
    },
  })
  const stage = new PostProcessStageComposite({
    inputPreviousStageTexture: false,
    stages: [scattering, skyStage],
  })
  stage.enabled = false
  scene.postProcessStages.add(stage)
  let lens: PostProcessStageComposite | PostProcessStage | undefined
  function outputMode() {
    if (original.sun && settings.flare) return 'flare'
    if (settings.gain !== 1 || settings.saturation !== 1 || settings.dither) return 'grade'
    return 'off'
  }
  function syncLens() {
    if (destroyed || scene.isDestroyed()) return
    if (lens) {
      scene.postProcessStages.remove(lens)
      lens = undefined
    }
    const mode = outputMode()
    if (!stage.enabled || mode === 'off') return
    const grading = {
      u_gain: () => settings.gain,
      u_saturation: () => settings.saturation,
      u_dither: () => settings.dither,
    }
    if (mode === 'grade') {
      lens = new PostProcessStage({ fragmentShader: flareShader, uniforms: grading })
      scene.postProcessStages.add(lens)
      return
    }
    const cloud = cloudTextures.get(scene)
    const mask = new PostProcessStage({
      textureScale: 1 / 8192,
      fragmentShader: (cloud ? '#define CLOUDS\n' : '') + solar + '\n' + visibilityShader,
      uniforms: { ...shared, u_columns: opticalDepthTable(), ...(cloud ? { u_cloud: cloud } : {}) },
    })
    lens = new PostProcessStageComposite({
      inputPreviousStageTexture: false,
      stages: [
        mask,
        new PostProcessStage({
          fragmentShader: '#define LENS_FLARE\n' + flareShader,
          uniforms: { ...grading, u_visibility: mask.name, u_flare: () => settings.flare },
        }),
      ],
    })
    scene.postProcessStages.add(lens)
  }
  refreshFlare.set(scene, syncLens)
  function setSun(active: boolean) {
    globe.enableLighting = active || original.lighting
    if (scene.sun && original.sun !== undefined) scene.sun.show = !active && original.sun
  }
  function sync(mode = scene.mode) {
    if (destroyed || scene.isDestroyed()) return
    const active = visible && physical && mode === SceneMode.SCENE3D
    if (visible && physical && !prepared) {
      if (!scene.pickPositionSupported) throw new Error('当前环境不支持物理大气所需的深度纹理。')
      skyStage.uniforms.u_columns = scattering.uniforms.u_columns = opticalDepthTable()
      prepared = true
    }
    if (stage.enabled !== active) {
      stage.enabled = active
      syncStars()
      setSun(active)
      syncLens()
    }
    if (active) physicalScenes.add(scene)
    else physicalScenes.delete(scene)
    if (sky) sky.show = visible && !active
    globe.showGroundAtmosphere = visible && !active
    fog.renderable = active ? false : original.fog
    scene.requestRender()
  }
  const start = scene.morphStart.addEventListener(() => sync(SceneMode.MORPHING))
  const complete = scene.morphComplete.addEventListener(() => sync())
  return {
    async catalogReady() {
      await loading
      return Boolean(catalog && scene.skyBox === catalog)
    },
    setMode(show: boolean, enhanced: boolean) {
      visible = show
      physical = enhanced
      try {
        sync()
      } catch (error) {
        physical = false
        sync()
        throw error
      }
    },
    update(values: AtmosphereOptions) {
      const previous = outputMode()
      const previousCatalog = settings.catalog
      for (const k of Object.keys(defaults) as (keyof AtmosphereOptions)[]) {
        const value = values[k]
        if (k === 'catalog') {
          if (value === 0 || value === 1) settings.catalog = value
          continue
        }
        if (Number.isFinite(value))
          settings[k] = Math.max(
            k === 'density' || k === 'exposure' || k === 'gain' ? 0.1 : 0,
            Math.min(k === 'aerial' || k === 'flare' || k === 'dither' ? 1 : 3, value),
          )
      }
      if (previous !== outputMode()) syncLens()
      if (previousCatalog !== settings.catalog) syncStars()
      if (!destroyed && !scene.isDestroyed()) scene.requestRender()
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      start()
      complete()
      physicalScenes.delete(scene)
      refreshFlare.delete(scene)
      if (catalog && !scene.isDestroyed() && scene.skyBox === catalog) scene.skyBox = nativeSky
      if (catalog && !catalog.isDestroyed()) catalog.destroy()
      if (scene.isDestroyed()) return
      if (lens) scene.postProcessStages.remove(lens)
      if (stage.enabled) setSun(false)
      scene.postProcessStages.remove(stage)
      if (sky && original.sky !== undefined) sky.show = original.sky
      globe.showGroundAtmosphere = original.ground
      fog.renderable = original.fog
      scene.requestRender()
    },
  }
}

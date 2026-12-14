import {
  Cartesian2,
  Cartesian3,
  Color,
  createGuid,
  PixelDatatype,
  PostProcessStage,
  PostProcessStageComposite,
  type Scene,
  SceneMode,
} from 'cesium'

import { hasAtmosphere, setCloudTexture } from '../atmosphere/createAtmosphere'

import { atmosphereTable } from './atmosphere'
import { createCloudHistory } from './cloudHistory'
import { loadCloudWind } from './cloudWind'
import compositeShader from './composite.glsl?raw'
import { getCloudNoiseAtlas, prepareCloudFields } from './noiseAtlas'
import {
  cloudQualityPresets,
  defaultCloudOptions,
  normalizeCloudOptions,
  type VolumetricCloudOptions,
} from './options'
import raymarchShader from './raymarch.glsl?raw'
import resolveShader from './resolve.glsl?raw'
import { temporalNoise } from './temporalNoise'

const animationInterval = 1000 / 30

interface DepthContext {
  readonly colorBufferFloat: boolean
  readonly floatingPointTexture: boolean
  readonly defaultTexture: unknown
  readonly uniformState: { globeDepthTexture?: unknown }
}

export function createVolumetricCloudLayer(
  scene: Scene,
  initialOptions: Partial<VolumetricCloudOptions> = {},
) {
  if (!scene.pickPositionSupported) throw new Error('当前环境不支持体积云所需的场景深度纹理。')

  let options = normalizeCloudOptions({ ...defaultCloudOptions, ...initialOptions })
  let stage: PostProcessStageComposite | undefined
  let timer: number | undefined
  let lastTick = 0
  let windAngle = 0
  let fieldTravel = 0
  let windMap: HTMLCanvasElement | undefined
  let windRequest: AbortController | undefined
  let moving = false
  let enabled = false
  let destroyed = false
  let cancelFields: (() => void) | undefined
  let useFallback = false
  const dayColor = new Color()
  const nightColor = new Color()
  Color.fromCssColorString(options.dayColor, dayColor)
  Color.fromCssColorString(options.nightColor, nightColor)
  const windRotation = new Cartesian2(1, 0)
  const radii = scene.ellipsoid.radii
  const radiiKm = Cartesian3.multiplyByScalar(radii, 0.001, new Cartesian3())
  // Cesium's packed globe depth can be absent when all geometry is outside the view.
  const { context } = scene as Scene & { readonly context: DepthContext }
  const hasSceneDepth = () => Boolean(context.uniformState.globeDepthTexture)
  const history = createCloudHistory(scene, context.defaultTexture, () => windAngle)

  function createStage(atlas: HTMLCanvasElement) {
    const profile = cloudQualityPresets[options.quality]
    const enhanced = profile.detail && !useFallback
    const distance = enhanced && context.colorBufferFloat && context.floatingPointTexture
    const defines = distance ? '#define CLOUD_DISTANCE\n' : ''
    const weatherDefines = enhanced
      ? '#define CLOUD_FIELDS\n' + (windMap ? '#define LOCAL_WIND\n' : '')
      : ''
    const shared = {
      ...(windMap && enhanced ? { u_windMap: windMap, u_fieldTravel: () => fieldTravel } : {}),
      u_noiseAtlas: atlas,
      u_radiiKm: radiiKm,
      u_windRotation: windRotation,
      u_baseKm: () => options.baseHeight * 0.001,
      u_thicknessKm: () => options.thickness * 0.001,
      u_coverage: () => options.coverage,
      u_stratus: () => options.stratus,
      u_cirrus: () => options.cirrus,
      u_turbulence: () => options.turbulence,
      u_travelKm: () => windAngle * radiiKm.x + fieldTravel,
      u_density: () => options.density,
      u_shapeFrequency: () => 1 / (280 * options.cloudScale),
      u_detailStrength: () => options.detailStrength,
      u_sunlightInfluence: () => options.sunlightInfluence,
      u_shadowStrength: () => options.shadowStrength,
      u_shafts: () => (hasAtmosphere(scene) ? options.shafts : 0),
      u_steps: () => (moving ? profile.movingSteps : profile.steps),
      u_detail: () => profile.detail && options.detailStrength > 0,
      u_readGlobeDepth: () => Boolean(scene.globe?.show),
    }
    const stages: PostProcessStage[] = []
    const shadowName = `cloud-shadow-${createGuid()}`
    if (enhanced) {
      stages.push(
        new PostProcessStage({
          name: shadowName,
          textureScale: profile.resolution * 0.5,
          fragmentShader: `${weatherDefines}#define SHADOW_PASS\n${raymarchShader}`,
          uniforms: { ...shared },
        }),
      )
    }
    const volume = new PostProcessStage({
      name: `cloud-volume-${createGuid()}`,
      textureScale: profile.resolution,
      clearColor: Color.TRANSPARENT,
      pixelDatatype: distance ? PixelDatatype.FLOAT : PixelDatatype.UNSIGNED_BYTE,
      fragmentShader: defines + weatherDefines + raymarchShader,
      uniforms: {
        ...shared,
        ...(enhanced
          ? {
              u_shadowMap: shadowName,
              u_temporalNoise: temporalNoise(),
              u_frameOffset: history.jitter,
              u_atmosphere: atmosphereTable(),
            }
          : {}),
        u_globeDepthTexture: () => context.uniformState.globeDepthTexture ?? context.defaultTexture,
        u_hasSceneDepth: hasSceneDepth,
        u_brightness: () => options.brightness,
        u_baseLight: () => options.baseLight,
        u_sunHighlight: () => options.sunHighlight,
        u_aerialPerspective: () => (hasAtmosphere(scene) ? options.aerialPerspective : 0),
        u_dayColor: dayColor,
        u_nightColor: nightColor,
      },
    })

    stages.push(volume)
    let cloudTexture = volume.name
    if (enhanced) {
      const resolve = new PostProcessStage({
        name: `cloud-resolve-${createGuid()}`,
        textureScale: profile.resolution,
        fragmentShader: defines + resolveShader,
        uniforms: {
          ...history.uniforms,
          u_volume: volume.name,
          u_referenceKm: () =>
            Math.max(
              1,
              Math.abs(scene.camera.positionCartographic.height - options.baseHeight) * 0.001,
            ),
        },
      })
      history.attach(resolve)
      stages.push(resolve)
      cloudTexture = resolve.name
    }
    const composite = new PostProcessStageComposite({
      inputPreviousStageTexture: false,
      stages: [
        ...stages,
        new PostProcessStage({
          fragmentShader: compositeShader,
          uniforms: { u_cloudTexture: cloudTexture, u_hasSceneDepth: hasSceneDepth },
        }),
      ],
    })
    return { composite, cloudTexture }
  }

  function stopAnimation() {
    window.clearTimeout(timer)
    timer = undefined
  }

  function advanceAnimation() {
    timer = undefined
    if (!stage || scene.isDestroyed() || document.hidden || options.windSpeed === 0) return
    const now = performance.now()
    const seconds = Math.min((now - lastTick) / 1000, 0.15)
    lastTick = now
    const influence =
      windMap && options.quality !== 'performance' && !useFallback ? options.windField : 0
    windAngle += (options.windSpeed * seconds * (1 - influence)) / radii.x
    fieldTravel += options.windSpeed * seconds * influence * 0.001
    windRotation.x = Math.cos(windAngle)
    windRotation.y = Math.sin(windAngle)
    scene.requestRender()
    timer = window.setTimeout(advanceAnimation, animationInterval)
  }

  function syncAnimation() {
    if (!stage || options.windSpeed === 0 || document.hidden) stopAnimation()
    else if (timer === undefined) {
      lastTick = performance.now()
      timer = window.setTimeout(advanceAnimation, animationInterval)
    }
  }

  function removeStage() {
    history.release()
    cancelFields?.()
    cancelFields = undefined
    if (!stage) return
    setCloudTexture(scene)
    if (!scene.isDestroyed()) scene.postProcessStages.remove(stage)
    stage = undefined
  }

  function fallback() {
    useFallback = true
    cancelFields = undefined
    syncScene()
  }

  function syncScene() {
    if (destroyed || scene.isDestroyed()) return
    if (enabled && options.coverage > 0 && scene.mode === SceneMode.SCENE3D) {
      if (
        options.windField > 0 &&
        options.quality !== 'performance' &&
        !useFallback &&
        !windMap &&
        !windRequest
      ) {
        const request = new AbortController()
        windRequest = request
        void loadCloudWind(options.windSource, request.signal)
          .then((canvas) => {
            if (request.signal.aborted || destroyed || scene.isDestroyed()) return
            windMap = canvas
            removeStage()
            syncScene()
          })
          .catch((error: unknown) => {
            if (!request.signal.aborted) console.warn('云层已回退到东向平流。', error)
          })
      }
      const atlas = getCloudNoiseAtlas(cloudQualityPresets[options.quality].detail && !useFallback)
      if (atlas) {
        if (!stage) {
          const { composite, cloudTexture } = createStage(atlas)
          scene.postProcessStages.add(composite)
          stage = composite
          setCloudTexture(scene, cloudTexture)
        }
      } else if (!cancelFields) {
        try {
          cancelFields = prepareCloudFields(() => {
            cancelFields = undefined
            syncScene()
          }, fallback)
        } catch {
          fallback()
        }
      }
    } else {
      removeStage()
    }
    syncAnimation()
    scene.requestRender()
  }

  const removeMoveStart = scene.camera.moveStart.addEventListener(() => {
    moving = true
  })
  const removeMoveEnd = scene.camera.moveEnd.addEventListener(() => {
    moving = false
    if (stage) scene.requestRender()
  })
  const removeMorphStart = scene.morphStart.addEventListener(() => {
    removeStage()
    stopAnimation()
  })
  const removeMorphComplete = scene.morphComplete.addEventListener(() => {
    moving = false
    syncScene()
  })
  document.addEventListener('visibilitychange', syncAnimation)

  return {
    setEnabled(visible: boolean) {
      if (enabled === visible) return
      enabled = visible
      syncScene()
    },
    update(next: Partial<VolumetricCloudOptions>) {
      const previous = options
      history.reset()
      options = normalizeCloudOptions({ ...options, ...next })
      if (
        options.windSource !== previous.windSource ||
        (previous.windField > 0 && options.windField === 0)
      ) {
        windRequest?.abort()
        windRequest = undefined
        fieldTravel = 0
        if (windMap) removeStage()
        windMap = undefined
      }
      if (options.dayColor !== previous.dayColor)
        Color.fromCssColorString(options.dayColor, dayColor)
      if (options.nightColor !== previous.nightColor)
        Color.fromCssColorString(options.nightColor, nightColor)
      if (options.quality !== previous.quality) removeStage()
      syncScene()
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      windRequest?.abort()
      windMap = undefined
      stopAnimation()
      removeStage()
      removeMoveStart()
      removeMoveEnd()
      removeMorphStart()
      removeMorphComplete()
      document.removeEventListener('visibilitychange', syncAnimation)
      if (!scene.isDestroyed()) scene.requestRender()
    },
  }
}

export type VolumetricCloudLayer = ReturnType<typeof createVolumetricCloudLayer>

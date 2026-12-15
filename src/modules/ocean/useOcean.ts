import {
  Cartesian2,
  Cartesian3,
  Cartesian4,
  Color,
  Material,
  Matrix4,
  SceneMode,
  type Viewer,
} from 'cesium'
import { computed, type Ref, ref, watch } from 'vue'

import { animateScene } from '@/modules/map/animateScene'

import { createCoast } from './coast'
import source from './ocean.glsl?raw'
import spectrum from './spectrum.glsl?raw'
import { createWaves } from './waves'

export const defaults = {
  enhance: true,
  nearDetail: 100,
  irregularity: 70,
  micro: 55,
  reflection: 65,
  farSmooth: 60,
  heightCm: 240,
  wavelength: 48,
  steepness: 65,
  layers: 5,
  variation: 75,
  threshold: 49,
  whitecaps: 80,
  grid: 1,
  opacity: 85,
  shallow: '#27b7b5',
  deep: '#08376a',
  depth: 3500,
  strength: 65,
  size: 100,
  density: 15,
  speed: 100,
  direction: 65,
  paused: false,
  highlight: true,
  brightness: 75,
  gloss: 75,
  fresnel: 65,
  foam: true,
  foamGain: 48,
  smoothing: 3,
  shallows: 260,
  transparency: 78,
  foamWidth: 24,
  coastQuality: 1,
  wind: false,
  windGain: 100,
  quality: 1,
}
export const waveDefaults = {
  ...defaults,
  shallow: '#106278',
  deep: '#072e50',
  heightCm: 320,
  wavelength: 38,
  threshold: 58,
  whitecaps: 68,
  opacity: 94,
  fresnel: 82,
}
const base = import.meta.env.BASE_URL + 'demos/'
const atlas = base + 'ocean/atlas/'
async function image(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal })
  if (!response.ok) throw Error(url)
  const blob = URL.createObjectURL(await response.blob())
  try {
    const img = new Image()
    img.src = blob
    await img.decode()
    return img
  } finally {
    URL.revokeObjectURL(blob)
  }
}

export function useOcean(viewer: Ref<Viewer | undefined | null>) {
  const mode = ref<'dynamic' | 'waves' | null>(null)
  const enabled = computed(() => mode.value !== null),
    panel = ref(false),
    loading = ref(false),
    error = ref('')
  const dynamic = ref({ ...defaults }),
    waves = ref({ ...waveDefaults }),
    waveStatus = ref('')
  const options = computed({
    get: () => (mode.value === 'waves' ? waves.value : dynamic.value),
    set: (value) => {
      if (mode.value === 'waves') waves.value = value
      else dynamic.value = value
    },
  })
  function preview() {
    const scene = viewer.value?.scene
    if (
      !scene ||
      scene.isDestroyed() ||
      scene.mode === SceneMode.MORPHING ||
      scene.mode === SceneMode.SCENE2D
    )
      return
    scene.camera.flyTo({
      destination: Cartesian3.fromDegrees(123.5, 30.8, 13),
      orientation: { heading: 0.35, pitch: -0.17, roll: 0 },
      duration: 1.6,
    })
    scene.requestRender()
  }
  watch(mode, (on) => {
    panel.value = !!on
    error.value = ''
  })
  watch(
    [viewer, enabled],
    ([v, on], _, cleanup) => {
      if (!v || !on || v.isDestroyed()) return
      const scene = v.scene,
        globe = scene.globe,
        controller = new AbortController(),
        signal = controller.signal
      const dispose: Array<() => void> = []
      loading.value = true
      cleanup(() => {
        controller.abort()
        loading.value = false
        for (const release of dispose.reverse()) release()
      })
      async function start() {
        const [world, wind, normals] = await Promise.all([
          image(atlas + 'world.png', signal),
          image(atlas + 'wind.png', signal),
          image(base + 'waterNormals.jpg', signal),
        ])
        if (signal.aborted) return
        const blank = Material.DefaultImageId
        const material = new Material({
          fabric: {
            type: 'ShanhaiDynamicOcean',
            source: spectrum + '\n' + source,
            uniforms: {
              oceanWorld: blank,
              oceanDetail: blank,
              oceanWind: blank,
              oceanNormals: blank,
              coastMap: blank,
              coastBounds: new Cartesian4(),
              coastTexel: 0,
              shoreSmooth: 2,
              shoreWidth: 180,
              shoreFade: 0.78,
              foamWidth: 24,
              patchOrigin: new Cartesian2(),
              detailWeight: 0,
              shallowTint: Color.WHITE,
              deepTint: Color.WHITE,
              depthRange: 1,
              strength: 0,
              waveScale: 6,
              density: 1,
              oceanTime: 0,
              bearing: 0,
              useWind: 0,
              windGain: 1,
              oceanQuality: 1,
              gloss: 1,
              fresnelGain: 0,
              highlightGain: 0,
              foamGain: 0,
              oceanOpacity: 0,
              waveBackdrop: 0,
              nearMix: 0,
              motionDetail: 1,
              nearStyle: new Cartesian4(),
              nearFilter: 1,
              nearPeriod: new Cartesian4(),
              nearLarge: new Cartesian3(),
              nearMedium: new Cartesian3(),
              nearSmall: new Cartesian3(),
              nearFine: new Cartesian3(),
              nearLatitude: 1,
              swellCenter: new Cartesian3(),
              swellCamera: new Cartesian3(),
              swellOrigin: new Cartesian2(),
              swellShape: new Cartesian4(),
              swellVariation: 0,
              swellLook: new Cartesian4(),
            },
          },
        })
        const u = material.uniforms
        Object.assign(u, {
          oceanWorld: world,
          oceanDetail: world,
          oceanWind: wind,
          oceanNormals: normals,
        })
        const previous = globe.material
        if (previous) {
          material.destroy()
          mode.value = null
          queueMicrotask(() => {
            error.value = '请先关闭占用地球材质的示例，再开启动态水域。'
          })
          return
        }
        globe.material = material
        dispose.push(() => {
          if (!scene.isDestroyed() && globe.material === material) {
            globe.material = previous
            scene.requestRender()
          }
          if (!material.isDestroyed()) material.destroy()
        })
        const animate = animateScene(scene, (dt) => {
          u.oceanTime += (dt * options.value.speed) / 100
        })
        dispose.push(() => animate(false))
        function refresh() {
          scene.requestRender()
          requestAnimationFrame(() => {
            if (!signal.aborted && !scene.isDestroyed()) scene.requestRender()
          })
        }
        function viewSpan() {
          return scene.mode === SceneMode.SCENE2D && 'right' in scene.camera.frustum
            ? Number(scene.camera.frustum.right) * 2
            : Math.max(1, scene.camera.positionCartographic.height)
        }
        // Reduce each world-space texture coordinate in double precision before
        // adding the fragment's camera-relative offset on the GPU.
        const surface = new Cartesian3()
        function phase(out: Cartesian3, point: Cartesian3, period: number) {
          out.x = (point.x % period) / period
          out.y = (point.y % period) / period
          out.z = (point.z % period) / period
        }
        function scale() {
          const pixels = scene.canvas.clientWidth || 1
          const span = viewSpan()
          const o = options.value
          // Narrow the dual-render interval only during fast zoom. At rest
          // the original 1–10 km blend and all user settings apply exactly.
          const width = 1800 + 7200 * u.motionDetail
          const t = Math.max(0, Math.min(1, 0.5 + (5500 - span) / width))
          u.nearMix = mode.value === 'dynamic' && o.enhance ? t * t * (3 - 2 * t) : 0
          if (u.nearMix > 0) {
            const c = scene.camera.positionCartographic
            u.nearLatitude = Math.cos(c.latitude)
            const point =
              scene.mode === SceneMode.SCENE3D
                ? scene.camera.positionWC
                : Cartesian3.fromRadians(c.longitude, c.latitude, 0, scene.globe.ellipsoid, surface)
            const p = u.nearPeriod
            const size = Math.max(0.2, o.size / 100)
            p.x = 8192 * size
            p.y = 512 * size
            p.z = (48 * size * 15) / Math.max(5, o.density)
            p.w = 5 * size
            phase(u.nearLarge, point, p.x)
            phase(u.nearMedium, point, p.y)
            phase(u.nearSmall, point, p.z)
            phase(u.nearFine, point, p.w)
          }
          u.waveScale = Math.min(
            21,
            Math.max(3, Math.log2((20037508 * pixels) / (span * options.value.size * 4))),
          )
        }
        let requested = '',
          active = '',
          generation = 0
        const cache = new Map<string, HTMLImageElement>()
        // Keep the displayed, georeferenced textures during navigation. Only
        // the newest pending result for each layer can reach the render loop.
        const uploads = new Map<string, () => void>()
        let timer: number | undefined
        let pendingView = false
        const lastView = Matrix4.clone(scene.camera.viewMatrix)
        let wavesMoving = false
        let lastSpan = viewSpan(),
          lastFrame = performance.now(),
          fastUntil = 0
        let loadingTiles: AbortController | undefined
        function enqueue(layer: string, upload: () => void) {
          uploads.set(layer, upload)
          scene.requestRender()
        }
        function settle() {
          pendingView = true
          window.clearTimeout(timer)
          timer = window.setTimeout(() => {
            timer = undefined
            wavesMoving = false
            scene.requestRender()
          }, 220)
        }
        function render() {
          const now = performance.now(),
            span = viewSpan()
          const change = Math.abs(Math.log(span / lastSpan))
          const elapsed = Math.max(1, now - lastFrame)
          // Track pans and rotations too, including small steps below camera.changed's threshold.
          const view = scene.camera.viewMatrix
          const moved = !Matrix4.equals(lastView, view)
          if (moved) Matrix4.clone(view, lastView)
          if (change > 0.001 || (mode.value === 'waves' && moved)) {
            wavesMoving = mode.value === 'waves'
            if (change > 0.012 && change / elapsed > 0.00018) fastUntil = now + 180
            lastSpan = span
            settle()
          }
          lastFrame = now
          const target = wavesMoving || (mode.value === 'dynamic' && now < fastUntil) ? 0 : 1
          const step = Math.min(1, elapsed / (target ? 200 : 80))
          u.motionDetail = target
            ? Math.min(1, u.motionDetail + step)
            : Math.max(0, u.motionDetail - step)
          if (u.motionDetail !== target || (!target && !wavesMoving)) scene.requestRender()
          scale()
          // A slow frame can outlast the debounce timer. Recheck the camera
          // here before dispatching work for a view that is already obsolete.
          if (timer !== undefined) return
          if (pendingView) {
            pendingView = false
            void detail()
          }
          if (!uploads.size) return
          const [layer, upload] = uploads.entries().next().value!
          uploads.delete(layer)
          upload()
          refresh()
        }
        dispose.push(() => {
          window.clearTimeout(timer)
          uploads.clear()
          loadingTiles?.abort()
        })
        const coast = createCoast(
          scene,
          material,
          refresh,
          (message) => {
            if (message || error.value.startsWith('精细岸线')) error.value = message
          },
          (upload) => enqueue('coast', upload),
        )
        dispose.push(coast.destroy)
        // Decide motion quality before the wave mesh's preRender callback.
        dispose.push(scene.preRender.addEventListener(render))
        dispose.push(
          watch(
            mode,
            (kind, _, stop) => {
              wavesMoving = false
              waveStatus.value = ''
              if (kind === 'waves') {
                try {
                  stop(
                    createWaves(
                      scene,
                      material,
                      () => waves.value,
                      () => wavesMoving,
                      (message) => {
                        waveStatus.value = message
                      },
                    ),
                  )
                } catch (error) {
                  waveStatus.value = '三维海浪初始化失败，已保留动态水面。'
                  console.error('三维海浪初始化失败', error)
                }
              }
            },
            { immediate: true, flush: 'sync' },
          ),
        )
        async function detail() {
          if (scene.mode === SceneMode.MORPHING) return
          scale()
          const center = scene.camera.pickEllipsoid(
            new Cartesian2(scene.canvas.clientWidth / 2, scene.canvas.clientHeight / 2),
          )
          const focus = center
            ? scene.globe.ellipsoid.cartesianToCartographic(center)
            : scene.camera.positionCartographic
          coast.update(focus.longitude, focus.latitude, viewSpan(), options.value.coastQuality)
          if (viewSpan() > 2600000 || options.value.quality === 0) {
            loadingTiles?.abort()
            uploads.delete('depth')
            generation++
            requested = ''
            u.detailWeight = 0
            scene.requestRender()
            return
          }
          const x = Math.floor(((focus.longitude + Math.PI) * 16) / Math.PI - 0.5)
          const y = Math.max(
            0,
            Math.min(14, Math.floor(((Math.PI / 2 - focus.latitude) * 16) / Math.PI - 0.5)),
          )
          const key = x + ':' + y
          if (requested === key) return
          requested = key
          const id = ++generation
          loadingTiles?.abort()
          uploads.delete('depth')
          if (active === key) {
            u.detailWeight = 1
            refresh()
            return
          }
          try {
            loadingTiles = new AbortController()
            const tileSignal = loadingTiles.signal
            const tiles = await Promise.all(
              [0, 1, 2, 3].map(async (i) => {
                const col = i % 2,
                  row = Math.floor(i / 2),
                  url = atlas + ((x + col + 32) % 32) + '-' + (y + row) + '.png'
                const tile = cache.get(url) ?? (await image(url, tileSignal))
                if (signal.aborted || id !== generation) return
                cache.set(url, tile)
                if (cache.size > 12) cache.delete(cache.keys().next().value!)
                return tile
              }),
            )
            if (signal.aborted || id !== generation) return
            enqueue('depth', () => {
              if (signal.aborted || id !== generation) return
              const canvas = document.createElement('canvas')
              canvas.width = canvas.height = 2048
              const ctx = canvas.getContext('2d')
              if (!ctx) {
                requested = ''
                error.value = '局部水域画布不可用，移动地图可重试。'
                return
              }
              tiles.forEach((tile, i) => {
                if (tile) ctx.drawImage(tile, (i % 2) * 1024, Math.floor(i / 2) * 1024)
              })
              active = key
              u.oceanDetail = canvas
              const remove = scene.postRender.addEventListener(() => {
                remove()
                u.patchOrigin = new Cartesian2(x / 32, 1 - (y + 2) / 16)
                u.detailWeight = 1
                if (error.value.startsWith('局部水域')) error.value = ''
                refresh()
              })
            })
          } catch {
            if (!signal.aborted && id === generation) {
              requested = ''
              u.detailWeight = 0
              error.value = '局部水域加载失败，已使用全球概览。移动地图可重试。'
              refresh()
            }
          }
        }
        dispose.push(
          scene.camera.moveEnd.addEventListener(settle),
          scene.camera.changed.addEventListener(settle),
          scene.morphComplete.addEventListener(settle),
        )
        dispose.push(
          watch(
            options,
            (o) => {
              Object.assign(u, {
                shallowTint: Color.fromCssColorString(o.shallow || defaults.shallow),
                deepTint: Color.fromCssColorString(o.deep || defaults.deep),
                depthRange: o.depth,
                strength: o.strength / 100,
                density: o.density / 10,
                bearing: (o.direction * Math.PI) / 180,
                useWind: Number(o.wind),
                windGain: o.windGain / 100,
                oceanQuality: o.quality,
                gloss: o.gloss,
                fresnelGain: o.fresnel / 100,
                highlightGain: o.highlight ? o.brightness / 100 : 0,
                foamGain: o.foam ? o.foamGain / 100 : 0,
                shoreSmooth: o.smoothing,
                shoreWidth: o.shallows,
                shoreFade: o.transparency / 100,
                foamWidth: o.foamWidth,
                oceanOpacity: o.opacity / 100,
                waveBackdrop: Number(mode.value === 'waves'),
                nearStyle: new Cartesian4(
                  o.nearDetail / 100,
                  o.irregularity / 100,
                  o.micro / 100,
                  o.reflection / 100,
                ),
                nearFilter: 0.6 + o.farSmooth / 65,
              })
              animate(!o.paused && o.speed > 0)
              void detail()
              refresh()
            },
            { immediate: true, deep: true },
          ),
        )
        loading.value = false
      }
      void start().catch(() => {
        if (!signal.aborted) {
          mode.value = null
          queueMicrotask(() => {
            error.value = '水域资源加载失败，请检查 atlas 数据后重新开启。'
          })
        }
      })
    },
    { flush: 'sync' },
  )
  return { mode, panel, loading, error, options, waveStatus, preview }
}

import {
  type Cartesian2,
  Cartesian3,
  Cartographic,
  Color,
  type Entity,
  HeadingPitchRange,
  Math as CesiumMath,
  Matrix4,
  ScreenSpaceEventHandler,
  ScreenSpaceEventType,
  type Viewer,
} from 'cesium'
import { computed, onBeforeUnmount, reactive, ref, shallowRef, watch } from 'vue'

import { demoHeight } from './landscape'
import type { Dam } from './reservoir'
import { type Frame, nextDomain, plannedVolume, type Scenario } from './solver'
import { createSurface, type Style } from './surface'
import { type Grid, sampleGrid } from './terrain'

export interface FloodProps {
  dam: boolean
  active: boolean
  viewer: Viewer
  hidden: boolean
  available: boolean
  terrain: boolean
  loading: boolean
}

export function useFlood(props: FloodProps) {
  const presets = {
    auto: { grow: true, cfd: false, width: 260, n: 65, flow: 48, duration: 180, horizon: 600 },
    local: { grow: false, cfd: true, width: 96, n: 33, flow: 24, duration: 20, horizon: 60 },
    region: {
      grow: false,
      cfd: false,
      width: 1200,
      n: 97,
      flow: 200,
      duration: 300,
      horizon: 1800,
    },
  }
  const model = ref<keyof typeof presets>(props.dam ? 'local' : 'auto')
  const config = reactive<Scenario & { cfd: boolean; coarsen: boolean; landscape: string }>({
    ...presets[model.value],
    landscape: 'valley',
    coarsen: true,
    threshold: 0.05,
    roughness: 0.035,
    open: true,
    triangle: false,
  })
  const dam = reactive<Dam>({ head: 8, gap: 18, delay: 2, opening: 2, upstream: 'north' })
  const inlet = reactive({ radius: 6, velocity: 0, bearing: 180, ramp: 0 })
  const zone = reactive({ enabled: false, radius: 30, roughness: 0.02 })
  const fine = ref(true)
  const shallowPoint = computed(() => !props.dam && !config.cfd)
  const planned = computed(() => plannedVolume(shallowPoint.value ? { ...config, inlet } : config))
  watch(
    () => config.duration,
    (duration) => {
      inlet.ramp = Math.min(inlet.ramp, duration / 2)
    },
  )
  watch(
    () => config.width,
    (width) => {
      inlet.radius = Math.min(inlet.radius, width / 2)
    },
  )
  watch(model, (key) => {
    Object.assign(config, presets[key])
    const { cfd } = config
    Object.assign(
      dam,
      cfd
        ? { head: 8, gap: 18, delay: 2, opening: 2 }
        : { head: 14, gap: 100, delay: 10, opening: 30 },
    )
    speed.value = key === 'region' ? 10 : 1
  })
  const style = reactive<Style>({
    mud: props.dam ? 0.48 : 0.12,
    mode: 4,
    wave: 1,
    foam: 1,
    range: 3,
    opacity: 0.86,
    lift: 0.06,
    threshold: config.threshold,
  })
  const center = shallowRef<Cartographic>()
  const demo = ref(false)
  const speed = ref(1)
  const error = ref('')
  const progress = ref(0)
  const picking = ref<'source' | 'probe' | null>(null)
  const frame = shallowRef<Frame>()
  const grid = shallowRef<Grid>()
  const busy = ref(false)
  const extending = ref(false)
  const running = ref(false)
  const probe = ref(-1)
  let gauge: { east: number; north: number } | undefined
  const stopped = ref(false)
  const locked = computed(() => busy.value || !!frame.value)
  let task: AbortController | undefined
  let worker: Worker | undefined
  let surface: ReturnType<typeof createSurface> | undefined
  let handler: ScreenSpaceEventHandler | undefined
  let marker: Entity | undefined, monitor: Entity | undefined
  let timer = 0,
    last = 0,
    pending = false
  const viewer = props.viewer
  const measure = computed(() => {
    const f = frame.value,
      g = grid.value,
      i = probe.value
    if (!f || !g || i < 0) return
    const j = i * 5
    return {
      bed: g.bed[i]!,
      depth: f.data[j]!,
      speed: Math.hypot(f.data[j + 1]!, f.data[j + 2]!),
      peak: f.data[j + 3]!,
      arrival: f.data[j + 4]!,
    }
  })
  function cancelPick() {
    handler?.destroy()
    handler = undefined
    picking.value = null
  }
  function pause() {
    running.value = false
    surface?.setPlaying(false)
    window.clearTimeout(timer)
  }
  function reset() {
    cancelPick()
    pause()
    task?.abort()
    task = undefined
    worker?.terminate()
    worker = undefined
    surface?.destroy()
    surface = undefined
    if (!viewer.isDestroyed()) {
      if (monitor) viewer.entities.remove(monitor)
      viewer.scene.requestRender()
    }
    monitor = undefined
    frame.value = grid.value = undefined
    probe.value = -1
    gauge = undefined
    busy.value = extending.value = pending = stopped.value = false
    progress.value = 0
    error.value = ''
  }
  function clear() {
    reset()
    if (marker && !viewer.isDestroyed()) viewer.entities.remove(marker)
    marker = undefined
    center.value = undefined
    demo.value = false
  }

  function pin(position: Cartesian3, color: Color) {
    return viewer.entities.add({
      position,
      point: {
        pixelSize: 10,
        color,
        outlineWidth: 2,
        outlineColor: Color.WHITE,
        disableDepthTestDistance: Infinity,
      },
    })
  }
  function setSource(point: Cartographic, synthetic: boolean) {
    clear()
    center.value = point
    demo.value = synthetic
    marker = pin(Cartographic.toCartesian(point), Color.ORANGE)
    viewer.scene.requestRender()
  }
  function setDemo() {
    const point = Cartographic.fromDegrees(110, 30, demoHeight(0, 0, config))
    setSource(point, true)
  }
  function valley() {
    setDemo()
    locate()
  }
  function preview() {
    if (locked.value || props.terrain || props.dam) return
    setDemo()
    style.mode = 4
    void start()
  }
  function replay() {
    reset()
    void start()
  }
  function locate() {
    const point = center.value
    if (!point) return
    const aspect = viewer.canvas.clientWidth / Math.max(1, viewer.canvas.clientHeight)
    const height = Math.max(point.height, grid.value?.high ?? point.height)
    viewer.camera.flyTo({
      destination: Cartesian3.fromRadians(
        point.longitude,
        point.latitude,
        height + (grid.value?.width ?? config.width) * 1.15 * Math.max(aspect, 1 / aspect),
      ),
      duration: 1,
    })
  }
  function inspectFlow(front = false) {
    const g = grid.value
    const data = frame.value?.data
    if (!g || !data) return
    let index = probe.value >= 0 ? probe.value : (g.n * g.n - 1) / 2
    if (front) {
      // Follow the farthest currently inundated cell without moving the gauge.
      const mid = (g.n - 1) / 2
      let best = -1
      for (let i = 0; i < g.n * g.n; i++) {
        if (data[5 * i]! < config.threshold) continue
        const distance = ((i % g.n) - mid) ** 2 + (Math.floor(i / g.n) - mid) ** 2
        if (distance > best) {
          best = distance
          index = i
        }
      }
      if (best < 0) return
    }
    const j = index * 3
    const pointSource = !front && !props.dam && probe.value < 0
    const span = config.grow ? Math.max(config.width * 0.45, (18 * g.width) / g.n) : g.width
    const downstream = pointSource && g.demo && config.landscape !== 'tank' ? span * 0.075 : 0
    const target = Matrix4.multiplyByPoint(
      g.transform,
      new Cartesian3(g.positions[j], g.positions[j + 1]! - downstream, g.positions[j + 2]),
      new Cartesian3(),
    )
    // Face upstream using local discharge. The source cell alone can have
    // negligible velocity as it feeds several neighbouring cells.
    let east = 0,
      north = 0
    const x = index % g.n,
      y = Math.floor(index / g.n)
    const radius = Math.ceil(config.n / 16)
    for (let row = Math.max(0, y - radius); row <= Math.min(g.n - 1, y + radius); row++) {
      for (let col = Math.max(0, x - radius); col <= Math.min(g.n - 1, x + radius); col++) {
        const k = 5 * (row * g.n + col)
        east += data[k]! * data[k + 1]!
        north += data[k]! * data[k + 2]!
      }
    }
    const upstream = { north: 0, south: Math.PI, east: Math.PI / 2, west: -Math.PI / 2 }
    const heading =
      props.dam && probe.value < 0
        ? upstream[dam.upstream] + 0.23
        : Math.hypot(east, north) > 0.01
          ? Math.atan2(-east, -north)
          : downstream
            ? 0.24
            : 0
    const pitch = g.high - g.low > g.width * 0.3 ? -42 : -29
    viewer.camera.cancelFlight()
    viewer.camera.lookAt(
      target,
      new HeadingPitchRange(
        heading,
        CesiumMath.toRadians(pitch),
        span * (props.dam ? 0.85 : pointSource ? 0.56 : 0.42),
      ),
    )
    viewer.camera.lookAtTransform(Matrix4.IDENTITY)
    viewer.scene.requestRender()
  }
  function pick(mode: 'source' | 'probe') {
    const previous = picking.value
    cancelPick()
    if (mode === previous) return
    error.value = ''
    picking.value = mode
    handler = new ScreenSpaceEventHandler(viewer.canvas)
    handler.setInputAction(cancelPick, ScreenSpaceEventType.RIGHT_CLICK)
    handler.setInputAction(({ position }: { position: Cartesian2 }) => {
      const ray = viewer.camera.getPickRay(position)
      const point = ray && viewer.scene.globe.pick(ray, viewer.scene)
      if (!point || !ray) {
        error.value = '未拾取到地面，请点击地球表面'
        return
      }
      const g = grid.value
      if (mode === 'source') {
        setSource(Cartographic.fromCartesian(point), false)
      } else if (g) {
        const local = Matrix4.multiplyByPoint(g.inverse, point, new Cartesian3())
        const dir = Matrix4.multiplyByPointAsVector(g.inverse, ray.direction, new Cartesian3())
        const cell = (x: number) => Math.floor((x / g.width + 0.5) * g.n)
        let x = cell(local.x),
          y = cell(local.y)
        if (g.demo && Math.abs(dir.z) > 0.01) {
          // Intersect the raised synthetic bed instead of the underlying ellipsoid.
          let z = g.bed[(g.n * g.n - 1) / 2]!
          for (let k = 0; k < 6; k++) {
            const t = (z - local.z) / dir.z
            x = cell(local.x + t * dir.x)
            y = cell(local.y + t * dir.y)
            if (x < 0 || y < 0 || x >= g.n || y >= g.n) break
            z = g.positions[3 * (y * g.n + x) + 2]!
          }
        }
        if (x < 0 || y < 0 || x >= g.n || y >= g.n) {
          error.value = '请在计算范围内选点'
          return
        }
        probe.value = y * g.n + x
        const dx = g.width / g.n
        gauge = { east: (x - (g.n - 1) / 2) * dx, north: (y - (g.n - 1) / 2) * dx }
        const j = 3 * probe.value
        if (monitor) viewer.entities.remove(monitor)
        monitor = pin(
          Matrix4.multiplyByPoint(
            g.transform,
            new Cartesian3(g.positions[j], g.positions[j + 1], g.positions[j + 2]),
            new Cartesian3(),
          ),
          Color.CYAN,
        )
        viewer.scene.requestRender()
        error.value = ''
        cancelPick()
      }
    }, ScreenSpaceEventType.LEFT_CLICK)
  }

  function schedule() {
    if (!running.value || pending) return
    window.clearTimeout(timer)
    timer = window.setTimeout(
      () => {
        if (document.hidden) {
          last = performance.now()
          schedule()
          return
        }
        const now = performance.now()
        pending = true
        worker?.postMessage({
          seconds: Math.min(0.25, (now - last) / 1000) * speed.value,
          stop: stopped.value,
        })
        last = now
      },
      Math.max(12, 50 - (performance.now() - last)),
    )
  }
  function resume() {
    if (!frame.value || frame.value.finished) return
    running.value = true
    surface?.setPlaying(true)
    last = performance.now()
    schedule()
  }
  function fail(message: string) {
    reset()
    error.value = message
  }
  async function start() {
    if (!center.value || locked.value || !props.available) return
    if (props.dam && dam.delay >= config.horizon) {
      error.value = '起溃时间应早于模拟结束时间'
      return
    }
    if (!props.dam && config.duration > config.horizon) {
      error.value = '模拟时长不能短于放水时长'
      return
    }
    if (viewer.scene.verticalExaggeration !== 1) {
      error.value = '请先将地形夸张系数恢复到 1'
      return
    }
    reset()
    busy.value = true
    task = new AbortController()
    const { signal } = task
    const options = { ...config }
    if (shallowPoint.value) {
      options.inlet = { ...inlet, ramp: config.triangle ? 0 : inlet.ramp }
      options.fine = !!config.grow && fine.value && config.width / config.n <= 16
      if (zone.enabled) options.zone = { radius: zone.radius, roughness: zone.roughness }
    }
    if (props.dam) {
      options.dam = { ...dam }
      options.duration = 1
      options.flow = 0
    }
    try {
      const g = await sampleGrid(
        viewer,
        center.value,
        options,
        demo.value,
        signal,
        (p) => (progress.value = p),
      )
      if (signal.aborted) return
      grid.value = g
      style.threshold = options.threshold
      surface = createSurface(
        viewer,
        g,
        style,
        props.dam && ['east', 'west'].includes(dam.upstream),
      )
      worker = new Worker(new URL('./flood.worker.ts', import.meta.url), { type: 'module' })
      worker.onerror = () => {
        if (!signal.aborted) fail('计算线程启动或运行失败')
      }
      let nextGrid: Grid | undefined
      worker.onmessage = async ({ data }: MessageEvent<Frame | { error: string } | null>) => {
        if (signal.aborted) return
        pending = false
        if (!data) {
          if (frame.value) surface?.draw(frame.value, speed.value)
          schedule()
          return
        }
        if ('error' in data) return fail(data.error)
        try {
          if (nextGrid && grid.value) {
            const replacement = createSurface(viewer, nextGrid, style, false, surface?.animation)
            replacement.setVisible(props.active)
            replacement.setPlaying(running.value)
            surface?.destroy()
            surface = replacement
            if (gauge) {
              const { width, n } = nextGrid
              const cell = (offset: number) => Math.floor((offset / width + 0.5) * n)
              probe.value = cell(gauge.north) * n + cell(gauge.east)
            }
            grid.value = nextGrid
            nextGrid = undefined
            extending.value = false
            last = performance.now()
          }
          surface?.draw(data, speed.value)
        } catch (reason) {
          return fail(
            reason instanceof Error ? reason.message : '水面更新失败，请检查 WebGL 2 支持',
          )
        }
        frame.value = data
        if (data.expand && grid.value && center.value) {
          const inner = grid.value
          pending = extending.value = true
          progress.value = 0
          error.value = ''
          surface?.setPlaying(false)
          try {
            nextGrid = await sampleGrid(
              viewer,
              center.value,
              { ...options, ...nextDomain(inner) },
              demo.value,
              signal,
              (p) => (progress.value = p),
              inner,
            )
            if (!signal.aborted) worker?.postMessage({ extend: nextGrid.bed })
          } catch (reason) {
            if (signal.aborted) return
            pending = extending.value = false
            pause()
            error.value = '外围高程加载失败，点「继续」重试。' + String(reason)
          }
          return
        }
        if (data.finished) pause()
        if (busy.value) {
          busy.value = false
          if (props.active) {
            if (!props.dam) inspectFlow()
            resume()
          }
        } else schedule()
      }
      worker.postMessage({ options, bed: g.bed })
    } catch (reason) {
      if (!signal.aborted)
        fail(reason instanceof Error ? reason.message : '高程采样失败，请检查地形服务')
    }
  }

  const coordinates = computed(() => {
    const p = center.value
    return p
      ? [p.longitude, p.latitude].map((r) => CesiumMath.toDegrees(r).toFixed(5)).join('°, ') + '°'
      : '未设置水源'
  })
  watch(style, () => {
    if (!viewer.isDestroyed()) viewer.scene.requestRender()
  })
  watch(
    () => props.active,
    (active) => {
      if (!active) {
        if (busy.value) reset()
        else pause()
        cancelPick()
      }
      if (marker) marker.show = active
      if (monitor) monitor.show = active
      surface?.setVisible(active)
    },
  )
  watch(
    () => [config.landscape, config.width],
    () => {
      if (demo.value && !locked.value) {
        if (props.dam) valley()
        else setDemo()
      }
    },
  )
  watch(
    () => props.hidden,
    () => cancelPick(),
  )
  watch(
    () => props.available,
    (ok) => {
      if (!ok) clear()
    },
  )
  watch(
    () => props.terrain,
    () => clear(),
  )
  onBeforeUnmount(clear)
  return {
    dam,
    inlet,
    zone,
    fine,
    planned,
    shallowPoint,
    model,
    extending,
    config,
    style,
    speed,
    center,
    demo,
    coordinates,
    frame,
    grid,
    measure,
    locked,
    running,
    stopped,
    busy,
    progress,
    picking,
    error,
    pick,
    valley,
    preview,
    replay,
    locate,
    inspectFlow,
    start,
    pause,
    resume,
    reset,
  }
}

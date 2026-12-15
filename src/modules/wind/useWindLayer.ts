import type { Viewer } from 'cesium'
import { computed, type Ref, ref, watch } from 'vue'

import { GpuWindRenderer } from './gpu/GpuWindRenderer'
import { defaultOptions, mixColor, paletteColors } from './options'
import { WindField } from './WindField'

export function useWindLayer(viewer: Ref<Viewer | null>) {
  const showWind = ref(false)
  const windLoading = ref(false)
  const windError = ref('')
  const windTime = ref('')
  const windMaxSpeed = ref(30)
  const windOptions = ref(defaultOptions(windMaxSpeed.value))
  const windColors = ref([...paletteColors(windOptions.value)])
  const windFps = ref(0)
  const windFrameInterval = ref(0)
  const windP95 = ref(0)
  const windTimeLabel = computed(() => windTime.value.replace('T', ' ').replace(':00.000Z', ' UTC'))
  let cached: WindField | undefined
  let renderer: GpuWindRenderer | undefined

  watch(
    [viewer, showWind],
    async ([instance, enabled], _, onCleanup) => {
      windLoading.value = false
      if (!instance || !enabled) return
      const controller = new AbortController()
      let stopped = false
      let removeRenderError: (() => void) | undefined
      let monitor = 0
      let previousFrame = 0
      let reportedAt = 0
      const intervals: number[] = []
      const measureFrame = (now: number) => {
        if (stopped) return
        if (previousFrame && !document.hidden) intervals.push(now - previousFrame)
        previousFrame = now
        if (now - reportedAt >= 1000 && intervals.length) {
          const sum = intervals.reduce((total, value) => total + value, 0)
          windFrameInterval.value = sum / intervals.length
          windFps.value = Math.round(1000 / windFrameInterval.value)
          intervals.sort((a, b) => a - b)
          windP95.value = Number(
            intervals[Math.min(intervals.length - 1, Math.floor(intervals.length * 0.95))]!.toFixed(
              1,
            ),
          )
          intervals.length = 0
          reportedAt = now
        }
        monitor = requestAnimationFrame(measureFrame)
      }
      const dispose = () => {
        renderer?.remove()
        renderer = undefined
      }
      onCleanup(() => {
        stopped = true
        controller.abort()
        cancelAnimationFrame(monitor)
        removeRenderError?.()
        dispose()
      })
      windLoading.value = true
      windError.value = ''
      try {
        if (!cached) {
          const response = await fetch(`${import.meta.env.BASE_URL}wind/gfs-10m.json`, {
            signal: controller.signal,
          })
          if (!response.ok) throw new Error(`风场文件请求失败 (${response.status})`)
          const data: unknown = await response.json()
          if (stopped) return
          cached = new WindField(data)
          windMaxSpeed.value = cached.maxSpeed
          windOptions.value = defaultOptions(cached.maxSpeed)
        }
        if (stopped || instance.isDestroyed()) return
        windTime.value = cached.validTime
        windOptions.value.playing = true
        renderer = new GpuWindRenderer(instance, cached, windOptions.value)
        removeRenderError = instance.scene.renderError.addEventListener((_scene, error) => {
          if (stopped || !renderer) return
          console.error('GPU wind rendering failed', error)
          dispose()
          windError.value = 'GPU 风场绘制失败，已关闭风场。'
          showWind.value = false
          requestAnimationFrame(() => {
            if (instance.isDestroyed()) return
            instance.useDefaultRenderLoop = true
            instance.scene.requestRender()
          })
        })
        windFps.value = 0
        windFrameInterval.value = 0
        windP95.value = 0
        monitor = requestAnimationFrame(measureFrame)
      } catch (error) {
        if (stopped) return
        windError.value = error instanceof Error ? error.message : '风场加载失败'
        showWind.value = false
      } finally {
        if (!stopped) windLoading.value = false
      }
    },
    { flush: 'post' },
  )

  watch(
    [showWind, () => paletteColors(windOptions.value)],
    ([enabled, colors], _, onCleanup) => {
      const target = [...colors]
      if (!enabled || !renderer || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        windColors.value = target
        return
      }
      const start = windColors.value
      const startedAt = performance.now()
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - startedAt) / 400))
        const progress = t * t * (3 - 2 * t)
        windColors.value = target.map((color, i) => mixColor(start[i]!, color, progress))
        if (t < 1) frame = requestAnimationFrame(tick)
      }
      let frame = requestAnimationFrame(tick)
      onCleanup(() => cancelAnimationFrame(frame))
    },
    { deep: true },
  )
  watch([windOptions, windColors], ([options, colors]) => renderer?.configure(options, colors), {
    deep: true,
  })

  return {
    showWind,
    windLoading,
    windError,
    windTimeLabel,
    windOptions,
    windColors,
    windMaxSpeed,
    windFps,
    windFrameInterval,
    windP95,
  }
}

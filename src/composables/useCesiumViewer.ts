import { Cartesian2, Cartesian3, Color, Math as CesiumMath, Viewer } from 'cesium'
import { onBeforeUnmount, onMounted, onUnmounted, type Ref, ref, shallowRef, watch } from 'vue'

import { createAtmosphere, defaults } from '@/modules/atmosphere/createAtmosphere'
import { useMapControls } from '@/modules/map/useMapControls'

const initialPosition = Cartesian3.fromDegrees(105, 26, 21_500_000)

export function useCesiumViewer(
  container: Ref<HTMLElement | null>,
  credits: Ref<HTMLElement | null>,
  navigationStart: number,
) {
  const stages = ['route', 'viewer', 'first-frame', 'tiles-ready'] as const
  for (const stage of stages) performance.clearMeasures('globe:' + stage)
  function measure(stage: (typeof stages)[number], start = navigationStart) {
    const name = 'globe:' + stage
    const end = performance.now()
    performance.measure(name, { start, end })
    if (import.meta.env.DEV) console.debug(name, Math.round(end - start), 'ms')
  }
  measure('route')
  const status = ref<'loading' | 'ready' | 'error'>('loading')
  const loadingImagery = ref(false)
  let stopStartup: (() => void) | undefined
  const showAtmosphere = ref(true)
  const physicalAtmosphere = ref(false)
  const atmosphereOptions = ref({ ...defaults })
  const atmosphereError = ref('')
  const heading = ref(0)
  const pointerCoordinates = ref('—, —')
  const pointerEvents = new AbortController()
  const viewer = shallowRef<Viewer | null>(null)
  const mapControls = useMapControls(viewer)
  let disposed = false

  function updateCamera() {
    const activeCamera = viewer.value?.camera
    if (!activeCamera) return
    heading.value = CesiumMath.toDegrees(activeCamera.heading)
  }

  function resetView() {
    viewer.value?.camera.setView({ destination: initialPosition })
    updateCamera()
  }

  function zoom(direction: 'in' | 'out') {
    const activeCamera = viewer.value?.camera
    if (!activeCamera) return
    const amount = Math.max(0, activeCamera.positionCartographic.height * 0.22)
    if (direction === 'in') activeCamera.zoomIn(amount)
    else activeCamera.zoomOut(amount)
    updateCamera()
  }

  onMounted(() => {
    try {
      if (!container.value || !credits.value || disposed) return

      const viewerStart = performance.now()
      const instance = new Viewer(container.value, {
        // 允许背景图示例透过透明场景显示画布背景。
        contextOptions: { webgl: { alpha: true } },
        animation: false,
        baseLayer: false,
        baseLayerPicker: false,
        fullscreenButton: false,
        geocoder: false,
        homeButton: false,
        infoBox: false,
        navigationHelpButton: false,
        sceneModePicker: false,
        selectionIndicator: false,
        timeline: false,
        creditContainer: credits.value,
        requestRenderMode: false,
      })
      viewer.value = instance
      measure('viewer', viewerStart)

      const { scene, camera, canvas } = instance
      const pixel = new Cartesian2()
      let overCanvas = false
      function updatePointerCoordinates() {
        if (!overCanvas) return
        const ray = camera.getPickRay(pixel)
        const point = ray && scene.globe.pick(ray, scene)
        const position = point && scene.ellipsoid.cartesianToCartographic(point)
        pointerCoordinates.value = position
          ? [position.longitude, position.latitude]
              .map((angle) => CesiumMath.toDegrees(angle).toFixed(5) + '°')
              .join(', ')
          : '—, —'
      }
      canvas.addEventListener(
        'pointermove',
        (event) => {
          pixel.x = event.offsetX
          pixel.y = event.offsetY
          overCanvas = true
          updatePointerCoordinates()
        },
        { signal: pointerEvents.signal },
      )
      canvas.addEventListener(
        'pointerleave',
        () => {
          overCanvas = false
          pointerCoordinates.value = '—, —'
        },
        { signal: pointerEvents.signal },
      )
      scene.postRender.addEventListener(updatePointerCoordinates)

      instance.scene.backgroundColor = Color.fromCssColorString('#080d19')
      instance.scene.globe.baseColor = Color.fromCssColorString('#203656')
      instance.camera.percentageChanged = 0.005
      instance.camera.changed.addEventListener(updateCamera)
      instance.camera.moveEnd.addEventListener(updateCamera)
      instance.scene.morphComplete.addEventListener(updateCamera)
      resetView()

      // 队列初始也为空，必须先观察到瓦片请求，避免误报底图就绪。
      let sawTiles = false
      let timeout: number | undefined
      const initialMap = mapControls.baseMap.value
      const removeFrame = scene.postRender.addEventListener(() => {
        if (status.value === 'loading') {
          status.value = 'ready'
          loadingImagery.value = true
          measure('first-frame')
          // 页面处于后台时首帧可能延迟。只限制辅助提示，不把超时记为成功。
          timeout = window.setTimeout(() => stopStartup?.(), 20000)
        }
        if (
          mapControls.imageryError.value ||
          !mapControls.showImagery.value ||
          mapControls.baseMap.value !== initialMap
        ) {
          stopStartup?.()
        } else if (!scene.globe.tilesLoaded) {
          sawTiles = true
        } else if (sawTiles) {
          measure('tiles-ready')
          stopStartup?.()
        }
      })
      const removeError = scene.renderError.addEventListener(() => {
        if (status.value === 'loading') status.value = 'error'
        stopStartup?.()
      })
      stopStartup = () => {
        window.clearTimeout(timeout)
        removeFrame()
        removeError()
        loadingImagery.value = false
        stopStartup = undefined
      }
    } catch (error) {
      if (disposed) return
      viewer.value?.destroy()
      viewer.value = null
      status.value = 'error'
      console.error('Cesium 初始化失败', error)
    }
  })

  watch(viewer, (instance, _, onCleanup) => {
    if (!instance) return
    const layer = createAtmosphere(instance.scene)
    const mode = watch(
      [showAtmosphere, physicalAtmosphere],
      ([visible, physical]) => {
        if (physical) atmosphereError.value = ''
        try {
          layer.setMode(visible, physical)
        } catch (error) {
          physicalAtmosphere.value = false
          atmosphereError.value = error instanceof Error ? error.message : '已恢复默认大气。'
        }
      },
      { immediate: true },
    )
    const settings = watch(atmosphereOptions, layer.update, { immediate: true })
    onCleanup(() => {
      mode()
      settings()
      layer.destroy()
    })
  })

  onBeforeUnmount(() => {
    disposed = true
    stopStartup?.()
    pointerEvents.abort()
  })

  onUnmounted(() => {
    viewer.value?.destroy()
    viewer.value = null
  })

  return {
    viewer,
    status,
    loadingImagery,
    showAtmosphere,
    atmosphereOptions,
    physicalAtmosphere,
    atmosphereError,
    heading,
    pointerCoordinates,
    resetView,
    zoom,
    ...mapControls,
  }
}

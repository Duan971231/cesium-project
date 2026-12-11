import {
  Cartesian2,
  Cartesian3,
  Cartesian4,
  Cartographic,
  ClassificationType,
  Color,
  EllipsoidTerrainProvider,
  GeometryInstance,
  GroundPrimitive,
  Material,
  MaterialAppearance,
  Math as CesiumMath,
  Primitive,
  Rectangle,
  RectangleGeometry,
  type Scene,
  SceneMode,
  type Viewer,
} from 'cesium'
import { computed, type Ref, ref, watch } from 'vue'

import source from './grid.glsl?raw'
import {
  defaultHexGridOptions,
  defaultSquareGridOptions,
  getGridStepKm,
  gridLayerOpacity,
  gridLayerViewDistance,
  type GridOptions,
  type GridShape,
} from './options'

const radius = 6_378_137
const eccentricitySquared = 0.0066943799901413165
const mercatorLimit = Math.atan(Math.sinh(Math.PI))
const circumference = 2 * Math.PI * radius
const referenceViewHeightRatio = 2 * Math.tan(Math.PI / 6)
const vectorComponents = ['x', 'y', 'z', 'w'] as const

function usesGeographicGrid(shape: GridShape, mode: SceneMode) {
  return shape === 'hexagon' && (mode === SceneMode.SCENE2D || mode === SceneMode.COLUMBUS_VIEW)
}

export function useGrid(viewer: Ref<Viewer | null>) {
  const showGrid = ref(false)
  const gridShape = ref<GridShape>('square')
  const squareOptions = ref(defaultSquareGridOptions())
  const hexOptions = ref(defaultHexGridOptions())
  const gridOptions = computed<GridOptions>({
    get: () => (gridShape.value === 'hexagon' ? hexOptions.value : squareOptions.value),
    set: (options) => {
      if (options.shape === 'hexagon') hexOptions.value = options
      else squareOptions.value = options
    },
  })
  const gridError = ref('')

  watch([viewer, showGrid], ([activeViewer, enabled], _, onCleanup) => {
    if (!enabled || !activeViewer || activeViewer.isDestroyed()) return

    gridError.value = ''
    try {
      onCleanup(createGrid(activeViewer.scene, () => gridOptions.value))
    } catch (error) {
      gridError.value = error instanceof Error ? error.message : '网格加载失败。'
      showGrid.value = false
    }
  })

  watch(gridOptions, () => viewer.value?.scene.requestRender())

  function viewGridLayer(index: number) {
    const instance = viewer.value
    const options = gridOptions.value
    const layer = options.layers[index]
    if (!showGrid.value || !instance || instance.isDestroyed() || !layer || layer.opacity === 0)
      return

    const { scene, camera, canvas } = instance
    if (scene.mode === SceneMode.MORPHING || !canvas.clientWidth || !canvas.clientHeight) return

    const bounds = Rectangle.fromDegrees(layer.west, layer.south, layer.east, layer.north)
    const screenCenter = new Cartesian2(canvas.clientWidth / 2, canvas.clientHeight / 2)
    const hit = camera.pickEllipsoid(screenCenter, scene.ellipsoid)
    const center =
      (hit && scene.ellipsoid.cartesianToCartographic(hit)) ?? camera.positionCartographic
    const target = Rectangle.contains(bounds, center) ? center : Rectangle.center(bounds)
    const zoomKm = gridLayerViewDistance(layer, getGridStepKm(options, index))
    const latitudeScale = usesGeographicGrid(options.shape, scene.mode)
      ? 1
      : Math.cos(target.latitude)
    const visibleHeight = zoomKm * 1000 * referenceViewHeightRatio * latitudeScale
    const pixels = camera.frustum.getPixelDimensions(
      canvas.clientWidth,
      canvas.clientHeight,
      1,
      1,
      new Cartesian2(),
    )
    const scale = visibleHeight / (pixels.y * canvas.clientHeight)
    // The 2D camera treats the destination height as the visible map width.
    const height =
      scene.mode === SceneMode.SCENE2D
        ? scale * pixels.x * canvas.clientWidth
        : scale + (scene.globe.getHeight(target) ?? 0)

    camera.setView({
      destination: Cartesian3.fromRadians(
        target.longitude,
        target.latitude,
        height,
        scene.ellipsoid,
      ),
      orientation: { heading: camera.heading, pitch: -CesiumMath.PI_OVER_TWO, roll: 0 },
    })
    scene.requestRender()
  }

  return { showGrid, gridShape, gridOptions, gridError, viewGridLayer }
}

function createGrid(scene: Scene, getOptions: () => GridOptions): () => void {
  if (!GroundPrimitive.isSupported(scene) || !GroundPrimitive.supportsMaterials(scene)) {
    throw new Error('当前图形环境不支持地表网格材质。')
  }

  const uniforms = {
    gridColor: new Color(),
    gridLineWidth: 1,
    gridHexagonal: false,
    gridGeographic: false,
    gridAnchor: new Cartesian4(),
    gridCameraOffset: new Cartesian3(),
    gridPlaneAnchor: new Cartesian2(),
    gridLayersA: Array.from({ length: 16 }, () => 0),
    gridLayersB: Array.from({ length: 16 }, () => 0),
    gridBoundsA: Array.from({ length: 16 }, () => 0),
    gridBoundsB: Array.from({ length: 16 }, () => 0),
    gridWrapA: new Cartesian4(),
    gridWrapB: new Cartesian4(),
  }
  function createMaterial(flat: boolean) {
    const material = new Material({
      strict: true,
      fabric: {
        type: flat ? 'ShanhaiMapGrid2D' : 'ShanhaiMapGrid',
        source: flat ? `\n#define GRID_PLANAR_2D\n${source}` : source,
        uniforms: {
          ...uniforms,
          // Fabric merges cached templates as objects, so declare matrix types explicitly.
          gridLayersA: { type: 'mat4' },
          gridLayersB: { type: 'mat4' },
          gridBoundsA: { type: 'mat4' },
          gridBoundsB: { type: 'mat4' },
        },
      },
    })
    Object.assign(material.uniforms, uniforms)
    return material
  }
  const groundMaterial = createMaterial(false)
  const planeMaterial = createMaterial(true)
  const groups = [
    { layers: uniforms.gridLayersA, bounds: uniforms.gridBoundsA, wrap: uniforms.gridWrapA },
    { layers: uniforms.gridLayersB, bounds: uniforms.gridBoundsB, wrap: uniforms.gridWrapB },
  ]

  const groundPrimitives = scene.groundPrimitives
  const ground = groundPrimitives.add(
    new GroundPrimitive({
      geometryInstances: createSurfaceGeometry(scene),
      appearance: new MaterialAppearance({ material: groundMaterial, flat: true }),
      classificationType: ClassificationType.TERRAIN,
      allowPicking: false,
      show: false,
    }),
  )
  const plane = scene.primitives.add(
    new Primitive({
      geometryInstances: createSurfaceGeometry(scene),
      appearance: new MaterialAppearance({
        material: planeMaterial,
        flat: true,
        renderState: { depthTest: { enabled: false } },
      }),
      allowPicking: false,
      show: false,
    }),
  )

  const anchor = new Cartographic()
  const surface = new Cartesian3()
  const pixelDimensions = new Cartesian2()
  let appliedOptions: GridOptions | undefined
  let terrainProvider = scene.globe.terrainProvider
  let terrainHeight = 0
  let nextHeightSample = 0

  const removeUpdate = scene.preRender.addEventListener(() => {
    const { camera, canvas } = scene
    if (
      scene.mode === SceneMode.MORPHING ||
      canvas.clientHeight === 0 ||
      canvas.clientWidth === 0
    ) {
      ground.show = false
      plane.show = false
      return
    }

    const options = getOptions()
    const position = camera.positionCartographic
    const { longitude, latitude, height } = position
    const is2D = scene.mode === SceneMode.SCENE2D
    const geographic = usesGeographicGrid(options.shape, scene.mode)
    const lat = Math.max(-mercatorLimit, Math.min(mercatorLimit, latitude))
    const cosLat = Math.cos(lat)
    const sinLat = Math.sin(lat)
    const normal = radius / Math.sqrt(1 - eccentricitySquared * sinLat * sinLat)
    const anchorLon = CesiumMath.negativePiToPi(longitude)
    const projectedX = radius * anchorLon
    const projectedY = radius * (geographic ? lat : Math.asinh(Math.tan(lat)))
    Cartesian4.fromElements(anchorLon, lat, normal, normal * cosLat, uniforms.gridAnchor)

    if (scene.mode === SceneMode.SCENE3D) {
      Cartographic.fromRadians(anchorLon, lat, 0, anchor)
      scene.ellipsoid.cartographicToCartesian(anchor, surface)
      Cartesian3.subtract(camera.positionWC, surface, uniforms.gridCameraOffset)
    } else {
      uniforms.gridPlaneAnchor.x = camera.positionWC.y
      // The current viewer uses GeographicProjection. Preserve the latitude offset at the polar cap.
      uniforms.gridPlaneAnchor.y = radius * lat
    }

    // Sample loaded terrain at a lower rate than rendering to avoid a mesh query on every frame.
    const provider = scene.globe.terrainProvider
    const now = performance.now()
    if (!is2D && !(provider instanceof EllipsoidTerrainProvider)) {
      if (provider !== terrainProvider || now >= nextHeightSample) {
        terrainHeight = scene.globe.getHeight(position) ?? 0
        nextHeightSample = now + 250
        terrainProvider = provider
      }
    } else {
      terrainHeight = 0
      nextHeightSample = 0
    }
    camera.frustum.getPixelDimensions(
      canvas.clientWidth,
      canvas.clientHeight,
      Math.max(0, height - terrainHeight),
      1,
      pixelDimensions,
    )
    const latitudeScale = geographic ? 1 : cosLat
    const zoomKm =
      (pixelDimensions.y * canvas.clientHeight) / (referenceViewHeightRatio * latitudeScale * 1000)
    const updateOptions = appliedOptions !== options
    const hexagonal = options.shape === 'hexagon'
    let visible = false
    for (const [groupIndex, { layers, bounds, wrap }] of groups.entries()) {
      for (const [column, component] of vectorComponents.entries()) {
        const layer = options.layers[groupIndex * 4 + column]
        const offset = column * 4
        const alpha = layer ? gridLayerOpacity(layer, zoomKm) : 0
        layers[offset + 1] = alpha
        if (!layer) continue

        const step = getGridStepKm(options, groupIndex * 4 + column) * 1000
        // Hex centers form two staggered lattices with a shared rectangular period.
        const periodX = hexagonal ? step * 3 : step
        const periodY = hexagonal ? step * Math.sqrt(3) : step
        if (updateOptions) {
          layers[offset] = step
          bounds[offset] = CesiumMath.toRadians(layer.west)
          bounds[offset + 1] = CesiumMath.toRadians(layer.south)
          bounds[offset + 2] = CesiumMath.toRadians(layer.east)
          bounds[offset + 3] = CesiumMath.toRadians(layer.north)
          wrap[component] = circumference % periodX
        }
        if (alpha <= 0) continue

        layers[offset + 2] = projectedX % periodX
        layers[offset + 3] = projectedY % periodY
        visible = true
      }
    }

    if (updateOptions) {
      Color.fromCssColorString(options.color, uniforms.gridColor)
      groundMaterial.uniforms.gridHexagonal = hexagonal
      planeMaterial.uniforms.gridHexagonal = hexagonal
      appliedOptions = options
    }

    const material = is2D ? planeMaterial : groundMaterial
    material.uniforms.gridLineWidth =
      options.lineWidth * (scene.drawingBufferWidth / canvas.clientWidth)
    material.uniforms.gridGeographic = geographic
    ground.show = visible && !is2D
    plane.show = visible && is2D
  })

  scene.requestRender()
  return () => {
    removeUpdate()
    if (!scene.isDestroyed()) {
      groundPrimitives.remove(ground)
      scene.primitives.remove(plane)
      scene.requestRender()
    }
    if (!groundMaterial.isDestroyed()) groundMaterial.destroy()
    if (!planeMaterial.isDestroyed()) planeMaterial.destroy()
  }
}

function createSurfaceGeometry(scene: Scene): GeometryInstance[] {
  const instances: GeometryInstance[] = []
  const latitudeLimit = CesiumMath.toDegrees(mercatorLimit)
  // Keep the ground shadow volumes local enough to cull around the horizon.
  for (let west = -180; west < 180; west += 45) {
    for (let south = -90; south < 90; south += 45) {
      instances.push(
        new GeometryInstance({
          geometry: new RectangleGeometry({
            rectangle: Rectangle.fromDegrees(
              west,
              Math.max(south, -latitudeLimit),
              west + 45,
              Math.min(south + 45, latitudeLimit),
            ),
            ellipsoid: scene.ellipsoid,
            granularity: CesiumMath.toRadians(2),
          }),
        }),
      )
    }
  }
  return instances
}

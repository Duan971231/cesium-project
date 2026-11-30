import {
  Cartesian3,
  Color,
  ColorGeometryInstanceAttribute,
  GeometryInstance,
  JulianDate,
  Math as CesiumMath,
  PerInstanceColorAppearance,
  PointPrimitiveCollection,
  PolygonHierarchy,
  Primitive,
  RectangleGeometry,
} from 'cesium'
import { ref, shallowRef } from 'vue'

import { analyzeFloodGrid } from '@/modules/analysis/analyzeFloodGrid'
import { analyzeSunlight } from '@/modules/analysis/analyzeSunlight'
import { analyzeTerrainViewshed } from '@/modules/analysis/analyzeTerrainViewshed'
import { createTerrainExcavation } from '@/modules/analysis/createTerrainExcavation'
import {
  type Coordinate2D,
  intersectConvexPolygon,
} from '@/modules/analysis/intersectConvexPolygon'
import { sampleElevationProfile } from '@/modules/analysis/sampleElevationProfile'
import { attachPrimitive } from '@/modules/map/attachPrimitive'

import { installSampleTerrain, sampleParkHeights } from './createSampleTerrain'
import type { StartDemo } from './demoTypes'
import { locatePark, parkCartographic, parkExtent, parkPosition } from './sampleLocation'

const profile: StartDemo = async ({ viewer, own, signal, report }) => {
  own(installSampleTerrain(viewer))
  const points = await sampleElevationProfile(
    [
      parkCartographic(-0.006, -0.002),
      parkCartographic(-0.0015, 0.002),
      parkCartographic(0.004, -0.0003),
    ],
    sampleParkHeights,
    { spacing: 20 },
  )
  signal.throwIfAborted()
  const positions = points.map(({ position }) =>
    Cartesian3.fromRadians(position.longitude, position.latitude, position.height + 4),
  )
  const path = viewer.entities.add({
    polyline: {
      positions,
      width: 5,
      material: Color.AQUAMARINE,
      depthFailMaterial: Color.AQUAMARINE.withAlpha(0.28),
    },
  })
  own({
    destroy() {
      if (!viewer.isDestroyed()) {
        viewer.entities.remove(path)
        viewer.scene.requestRender()
      }
    },
  })
  locatePark(viewer, 2000, { pitch: -48, height: 35 })
  const values = points.map((point) => ({ x: point.distance, y: point.height }))
  const heights = points.flatMap(({ height }) => (height === undefined ? [] : [height]))
  report(
    `样例地形 · ${points.length} 个采样点 · 高程 ${Math.min(...heights).toFixed(1)}–${Math.max(...heights).toFixed(1)} m`,
  )
  return [{ type: 'chart', label: '路线高程剖面', xUnit: '米', yUnit: '米', points: () => values }]
}

const viewshed: StartDemo = async ({ viewer, own, signal, report }) => {
  own(installSampleTerrain(viewer))
  const observerHeight = ref(27)
  const observer = parkCartographic()
  const collection = new PointPrimitiveCollection()
  own(attachPrimitive(viewer.scene, collection))
  const colors = { visible: Color.MEDIUMAQUAMARINE, hidden: Color.SALMON, unknown: Color.GRAY }
  let run = 0
  async function update(height: number) {
    observerHeight.value = height
    const current = ++run
    const rays = await analyzeTerrainViewshed(
      { observer, observerHeight: height, radius: 560, directions: 48, steps: 13 },
      sampleParkHeights,
    )
    if (signal.aborted || current !== run) return
    collection.removeAll()
    let visible = 0
    let total = 0
    for (const ray of rays) {
      for (const point of ray) {
        total++
        if (point.visibility === 'visible') visible++
        if (point.visibility === 'unknown') continue
        collection.add({
          position: Cartesian3.fromRadians(
            point.position.longitude,
            point.position.latitude,
            point.position.height + 2,
          ),
          pixelSize: 5,
          color: colors[point.visibility],
          disableDepthTestDistance: Number.POSITIVE_INFINITY,
        })
      }
    }
    const [ground] = await sampleParkHeights([observer])
    if (signal.aborted || current !== run || !ground) return
    collection.add({
      position: Cartesian3.fromRadians(ground.longitude, ground.latitude, ground.height + height),
      pixelSize: 12,
      color: Color.WHITE,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    })
    viewer.scene.requestRender()
    report(`样例地形 · 绿色可见，红色受遮挡 · 可见采样 ${visible}/${total}`)
  }
  locatePark(viewer, 1550, { pitch: -80, height: 50 })
  await update(observerHeight.value)
  return [
    {
      type: 'range',
      label: '观测高度（米）',
      min: 2,
      max: 150,
      step: 1,
      value: () => observerHeight.value,
      change: update,
    },
  ]
}

const flood: StartDemo = async ({ viewer, own, signal, report }) => {
  own(installSampleTerrain(viewer))
  const height = ref(92)
  let surface: ReturnType<typeof attachPrimitive<Primitive>> | undefined
  let run = 0
  own({ destroy: () => surface?.destroy() })
  locatePark(viewer, 1850, { pitch: -78, height: 55 })
  async function update(level: number) {
    height.value = level
    const current = ++run
    const area = await analyzeFloodGrid(
      { extent: parkExtent(0.0055, 0.0048), waterHeight: level, columns: 25, rows: 25 },
      sampleParkHeights,
    )
    if (signal.aborted || current !== run) return
    surface?.destroy()
    const geometries = area.cells.flatMap((cell) => {
      if (!cell.depth) return []
      const color = Color.fromBytes(58, 171, 225).withAlpha(
        Math.min(0.78, 0.28 + cell.depth * 0.01),
      )
      return [
        new GeometryInstance({
          geometry: new RectangleGeometry({
            rectangle: cell.extent,
            height: level + 0.5,
            vertexFormat: PerInstanceColorAppearance.FLAT_VERTEX_FORMAT,
          }),
          attributes: { color: ColorGeometryInstanceAttribute.fromColor(color) },
        }),
      ]
    })
    surface = geometries.length
      ? attachPrimitive(
          viewer.scene,
          new Primitive({
            geometryInstances: geometries,
            appearance: new PerInstanceColorAppearance({ flat: true, translucent: true }),
            allowPicking: false,
          }),
        )
      : undefined
    report(`样例地形 · 阈值覆盖约 ${(area.submergedArea / 1_000_000).toFixed(3)} km²。`)
    viewer.scene.requestRender()
  }
  await update(height.value)
  return [
    {
      type: 'range',
      label: '水位（米）',
      min: 10,
      max: 185,
      step: 1,
      value: () => height.value,
      change: update,
    },
  ]
}

const excavation: StartDemo = async ({ viewer, own, signal, report }) => {
  own(installSampleTerrain(viewer))
  const corners = await sampleParkHeights([
    parkCartographic(-0.0015, -0.0008),
    parkCartographic(0.0015, -0.0008),
    parkCartographic(0.0015, 0.0015),
    parkCartographic(-0.0015, 0.0015),
  ])
  signal.throwIfAborted()
  const positions = corners.map((point) => Cartesian3.fromRadians(point.longitude, point.latitude))
  const edgeHeights = corners.map((point) => point.height)
  const min = Math.min(...edgeHeights)
  const depth = ref(30)
  let current: ReturnType<typeof createTerrainExcavation> | undefined
  own({ destroy: () => current?.destroy() })
  function update(value: number) {
    depth.value = value
    current?.destroy()
    current = createTerrainExcavation(viewer, { positions, edgeHeights, floorHeight: min - value })
    report(`样例地形 · 底面高程 ${(min - value).toFixed(1)} m。`)
  }
  update(depth.value)
  locatePark(viewer, 620, { pitch: -51, height: 36 })
  return [
    {
      type: 'range',
      label: '低于最低边缘（米）',
      min: 5,
      max: 60,
      step: 5,
      value: () => depth.value,
      change: update,
    },
  ]
}

const sunlight: StartDemo = ({ viewer, own, report }) => {
  const season = ref('summer')
  const days = { summer: '2026-06-21', winter: '2026-12-21' } as const
  const points = shallowRef<{ x: number; y: number }[]>([])
  const entity = viewer.entities.add({
    position: parkPosition(0, 0, 3),
    point: { color: Color.GOLD, pixelSize: 13, outlineColor: Color.WHITE, outlineWidth: 2 },
  })
  own({
    destroy() {
      if (!viewer.isDestroyed()) {
        viewer.entities.remove(entity)
        viewer.scene.requestRender()
      }
    },
  })
  locatePark(viewer, 1100)
  function update(value: string) {
    if (value !== 'summer' && value !== 'winter') return
    season.value = value
    const date = days[value]
    const result = analyzeSunlight(
      parkCartographic(),
      JulianDate.fromIso8601(`${date}T00:00:00+08:00`),
    )
    points.value = result.samples.map(({ hour, elevation }) => ({
      x: hour,
      y: CesiumMath.toDegrees(elevation),
    }))
    report(`${date} · UTC+8 · 太阳高于地平线约 ${result.sunlightHours.toFixed(1)} 小时。`)
  }
  update(season.value)
  return [
    {
      type: 'select',
      label: '日期',
      options: [
        { value: 'summer', label: '夏至样例' },
        { value: 'winter', label: '冬至样例' },
      ],
      value: () => season.value,
      change: update,
    },
    { type: 'chart', label: '太阳高度角', xUnit: '时', yUnit: '°', points: () => points.value },
  ]
}

const intersection: StartDemo = ({ viewer, own, report }) => {
  const regionA: Coordinate2D[] = [
    [120.117, 30.232],
    [120.123, 30.232],
    [120.123, 30.238],
    [120.117, 30.238],
  ]
  const regionB: Coordinate2D[] = [
    [120.12, 30.235],
    [120.125, 30.234],
    [120.126, 30.241],
    [120.12, 30.241],
  ]
  const result = intersectConvexPolygon(regionA, regionB)
  const draw = (coordinates: Coordinate2D[], color: Color, height: number) =>
    viewer.entities.add({
      polygon: {
        hierarchy: new PolygonHierarchy(
          coordinates.map(([lon, lat]) => Cartesian3.fromDegrees(lon, lat)),
        ),
        height,
        material: color,
      },
    })
  const first = draw(regionA, Color.DEEPSKYBLUE.withAlpha(0.45), 1)
  const second = draw(regionB, Color.TOMATO.withAlpha(0.45), 2)
  const overlap = draw(result, Color.GOLD.withAlpha(0.83), 4)
  own({
    destroy() {
      if (!viewer.isDestroyed()) {
        for (const entity of [first, second, overlap]) viewer.entities.remove(entity)
        viewer.scene.requestRender()
      }
    },
  })
  const shown = ref(true)
  locatePark(viewer, 1600, { pitch: -90 })
  report('黄色区域是两个凸多边形的平面交集。')
  return [
    {
      type: 'switch',
      label: '显示交集',
      value: () => shown.value,
      change(value) {
        shown.value = value
        overlap.show = value
        viewer.scene.requestRender()
      },
    },
  ]
}

export const analysisDemos = { profile, viewshed, flood, excavation, sunlight, intersection }

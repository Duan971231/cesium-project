import { Cartesian3, Cartographic, Ellipsoid, Matrix4, Transforms } from 'cesium'

import type { SampleHeights } from './sampleElevationProfile'

interface ViewshedOptions {
  observer: Cartographic
  observerHeight: number
  radius: number
  directions?: number
  steps?: number
  ellipsoid?: Ellipsoid
}

export async function analyzeTerrainViewshed(
  {
    observer,
    observerHeight,
    radius,
    directions = 36,
    steps = 15,
    ellipsoid = Ellipsoid.WGS84,
  }: ViewshedOptions,
  sampleHeights: SampleHeights,
) {
  if (
    !Number.isFinite(radius) ||
    radius <= 0 ||
    !Number.isFinite(observerHeight) ||
    observerHeight < 0 ||
    !Number.isInteger(directions) ||
    directions < 3 ||
    !Number.isInteger(steps) ||
    steps < 2 ||
    directions * steps > 20_000
  ) {
    throw new RangeError('请检查观测高度、半径和采样数量。')
  }
  const center = ellipsoid.cartographicToCartesian(
    new Cartographic(observer.longitude, observer.latitude, 0),
  )
  const frame = Transforms.eastNorthUpToFixedFrame(center, ellipsoid)
  const origin = ellipsoid.geodeticSurfaceNormal(center)
  const local = new Cartesian3()
  const world = new Cartesian3()
  const points = [new Cartographic(observer.longitude, observer.latitude, 0)]
  for (let ray = 0; ray < directions; ray++) {
    const angle = (Math.PI * 2 * ray) / directions
    for (let step = 1; step <= steps; step++) {
      const distance = (radius * step) / steps
      local.x = Math.sin(angle) * distance
      local.y = Math.cos(angle) * distance
      const point = ellipsoid.cartesianToCartographic(Matrix4.multiplyByPoint(frame, local, world))
      if (!point) throw new Error('无法投影观测采样点。')
      point.height = 0
      points.push(point)
    }
  }
  const samples = await sampleHeights(points)
  const ground = samples[0]
  if (samples.length !== points.length || !ground || !Number.isFinite(ground.height)) {
    throw new Error('缺少观测点高程或采样结果不完整。')
  }
  const eye = ellipsoid.cartographicToCartesian(
    new Cartographic(ground.longitude, ground.latitude, ground.height + observerHeight),
  )
  const displacement = new Cartesian3()
  return Array.from({ length: directions }, (_, ray) => {
    let horizon = -Infinity
    let missing = false
    return samples.slice(1 + ray * steps, 1 + (ray + 1) * steps).map((position) => {
      if (!Number.isFinite(position.height)) {
        missing = true
        return { position, visibility: 'unknown' } as const
      }
      ellipsoid.cartographicToCartesian(position, world)
      Cartesian3.subtract(world, eye, displacement)
      const angle = Math.atan2(
        Cartesian3.dot(displacement, origin),
        Cartesian3.magnitude(Cartesian3.cross(displacement, origin, local)),
      )
      const visibility = angle < horizon - 1e-8 ? 'hidden' : missing ? 'unknown' : 'visible'
      horizon = Math.max(horizon, angle)
      return { position, visibility } as const
    })
  })
}

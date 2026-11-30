import { Cartographic, Ellipsoid, EllipsoidGeodesic, Rectangle } from 'cesium'

import type { SampleHeights } from './sampleElevationProfile'

interface FloodGridOptions {
  extent: Rectangle
  waterHeight: number
  columns?: number
  rows?: number
  ellipsoid?: Ellipsoid
}

export async function analyzeFloodGrid(
  { extent, waterHeight, columns = 20, rows = 20, ellipsoid = Ellipsoid.WGS84 }: FloodGridOptions,
  sampleHeights: SampleHeights,
) {
  if (
    !Number.isFinite(waterHeight) ||
    extent.east <= extent.west ||
    extent.north <= extent.south ||
    !Number.isInteger(rows) ||
    rows < 1 ||
    !Number.isInteger(columns) ||
    columns < 1 ||
    rows * columns > 20_000
  ) {
    throw new RangeError('请使用有效水位、采样网格及未跨越日期变更线的范围。')
  }
  const longitudeStep = (extent.east - extent.west) / columns
  const latitudeStep = (extent.north - extent.south) / rows
  const extents: Rectangle[] = []
  const points: Cartographic[] = []
  const areas: number[] = []
  for (let row = 0; row < rows; row++) {
    const south = extent.south + row * latitudeStep
    const north = south + latitudeStep
    const latitude = (south + north) * 0.5
    const width = new EllipsoidGeodesic(
      new Cartographic(extent.west, latitude),
      new Cartographic(extent.west + longitudeStep, latitude),
      ellipsoid,
    ).surfaceDistance
    const height = new EllipsoidGeodesic(
      new Cartographic(extent.west, south),
      new Cartographic(extent.west, north),
      ellipsoid,
    ).surfaceDistance
    for (let column = 0; column < columns; column++) {
      const west = extent.west + column * longitudeStep
      extents.push(new Rectangle(west, south, west + longitudeStep, north))
      points.push(new Cartographic(west + longitudeStep * 0.5, latitude))
      areas.push(width * height)
    }
  }
  const samples = await sampleHeights(points)
  if (samples.length !== points.length) throw new Error('高程返回的采样数与网格不一致。')
  let submergedArea = 0
  let unknownArea = 0
  const cells = samples.map((position, index) => {
    const area = areas[index]!
    const depth = Number.isFinite(position.height)
      ? Math.max(0, waterHeight - position.height)
      : undefined
    if (depth === undefined) unknownArea += area
    else if (depth > 0) submergedArea += area
    return { extent: extents[index]!, position, depth, area }
  })
  return { cells, submergedArea, unknownArea }
}

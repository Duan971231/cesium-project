import {
  Cartographic,
  Ellipsoid,
  EllipsoidGeodesic,
  EllipsoidTerrainProvider,
  sampleTerrain,
  sampleTerrainMostDetailed,
  type TerrainProvider,
} from 'cesium'

export type SampleHeights = (points: Cartographic[]) => Promise<Cartographic[]>

export function terrainHeightSampler(provider: TerrainProvider, level = 12): SampleHeights {
  if (provider instanceof EllipsoidTerrainProvider) {
    return async (points) =>
      points.map((point) => new Cartographic(point.longitude, point.latitude, 0))
  }
  return (points) =>
    provider.availability
      ? sampleTerrainMostDetailed(provider, points, true)
      : sampleTerrain(provider, level, points, true)
}

export async function sampleElevationProfile(
  positions: readonly Cartographic[],
  sampleHeights: SampleHeights,
  { spacing = 30, ellipsoid = Ellipsoid.WGS84 }: { spacing?: number; ellipsoid?: Ellipsoid } = {},
) {
  if (positions.length < 2 || !Number.isFinite(spacing) || spacing <= 0) {
    throw new RangeError('高程剖面需要至少两个位置和正数采样间距。')
  }
  const points: Cartographic[] = []
  const distances: number[] = []
  let distance = 0
  for (let index = 1; index < positions.length; index++) {
    const start = positions[index - 1]!
    const end = positions[index]!
    if (start.longitude === end.longitude && start.latitude === end.latitude) continue
    const segment = new EllipsoidGeodesic(start, end, ellipsoid)
    const length = segment.surfaceDistance
    const steps = Math.max(1, Math.ceil(length / spacing))
    if (points.length + steps > 20_000) throw new RangeError('采样点过多，请增大间距。')
    for (let step = points.length === 0 ? 0 : 1; step <= steps; step++) {
      const offset = (length * step) / steps
      points.push(segment.interpolateUsingSurfaceDistance(offset))
      distances.push(distance + offset)
    }
    distance += length
  }
  if (points.length < 2) throw new RangeError('剖面路径至少需要两个不同的平面位置。')
  const samples = await sampleHeights(points)
  if (samples.length !== points.length) throw new Error('高程返回的采样数与请求不一致。')
  return samples.map((position, index) => ({
    distance: distances[index]!,
    position,
    height: Number.isFinite(position.height) ? position.height : undefined,
  }))
}

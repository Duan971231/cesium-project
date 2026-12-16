import {
  Cartesian3,
  Cartographic,
  EllipsoidTerrainProvider,
  Matrix4,
  Transforms,
  type Viewer,
} from 'cesium'

import { terrainHeightSampler } from '../../analysis/sampleElevationProfile.ts'

import { demoHeight } from './landscape.ts'
import { innerIndex, type Scenario } from './solver.ts'

export async function sampleGrid(
  viewer: Viewer,
  center: Cartographic,
  options: Scenario,
  demo: boolean,
  signal: AbortSignal,
  progress: (percent: number) => void,
  inner?: {
    n: number
    width: number
    bed: Float64Array
    positions: Float32Array
    initialSpacing: number
  },
) {
  const { width, n } = options
  const initialSpacing = inner?.initialSpacing ?? width / n
  const provider = viewer.terrainProvider
  if (!demo && provider instanceof EllipsoidTerrainProvider) throw Error('请先开启地形高程')
  const transform = Transforms.eastNorthUpToFixedFrame(
    Cartesian3.fromRadians(center.longitude, center.latitude),
  )
  const inverse = Matrix4.inverseTransformation(transform, new Matrix4())
  const bed = new Float64Array(n * n)
  const positions = new Float32Array(n * n * 3)
  const sample = terrainHeightSampler(provider)
  const scratch = new Cartesian3()
  let low = Infinity,
    high = -Infinity
  const indices: number[] = []
  for (let i = 0; i < bed.length; i++) {
    const old = inner ? innerIndex(i, inner, options) : -1
    if (inner && old >= 0) {
      bed[i] = inner.bed[old]!
      positions.set(inner.positions.subarray(3 * old, 3 * old + 3), 3 * i)
      low = Math.min(low, bed[i]!)
      high = Math.max(high, bed[i]!)
    } else indices.push(i)
  }
  for (let start = 0; start < indices.length; start += 2048) {
    signal.throwIfAborted()
    const points: Cartographic[] = []
    const end = Math.min(indices.length, start + 2048)
    for (let k = start; k < end; k++) {
      const i = indices[k]!
      const x = ((i % n) + 0.5) / n - 0.5,
        y = (Math.floor(i / n) + 0.5) / n - 0.5
      Matrix4.multiplyByPoint(transform, new Cartesian3(x * width, y * width, 0), scratch)
      const point = Cartographic.fromCartesian(scratch)
      if (demo) point.height = demoHeight(x, y, options, initialSpacing)
      points.push(point)
    }
    if (!demo) await sample(points)
    signal.throwIfAborted()
    if (!demo && viewer.terrainProvider !== provider) throw Error('地形已切换，请重新采样')
    for (const [k, point] of points.entries()) {
      const z = point.height
      if (!Number.isFinite(z)) throw Error('采样区域缺少高程，请更换位置')
      low = Math.min(low, z)
      high = Math.max(high, z)
      const index = indices[start + k]!
      bed[index] = z
      Cartesian3.fromRadians(point.longitude, point.latitude, z, undefined, scratch)
      Matrix4.multiplyByPoint(inverse, scratch, scratch)
      const j = 3 * index
      positions[j] = scratch.x
      positions[j + 1] = scratch.y
      positions[j + 2] = scratch.z
    }
    progress(Math.round((100 * end) / indices.length))
  }
  return {
    bed,
    positions,
    transform,
    inverse,
    low,
    high,
    width,
    n,
    demo,
    initialSpacing,
    fine: !!options.fine,
    radius: options.inlet?.radius,
    ramp: options.triangle ? options.duration / 2 : (options.inlet?.ramp ?? 0),
    duration: options.duration,
  }
}

export type Grid = Awaited<ReturnType<typeof sampleGrid>>

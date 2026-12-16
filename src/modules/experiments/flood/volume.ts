import { reservoir } from './reservoir.ts'
import { type Frame, type Scenario, validateGrid } from './solver.ts'

export const levels = 28
const g = 9.81
const eps = 1e-5

// Single-fluid free surface. Air pressure is constant. Velocities live on
// positive MAC faces, VOF at cell centres, one ghost layer.
export function createVolume(base: Float64Array, options: Scenario) {
  validateGrid(base, options)
  const { n, width, threshold, open, horizon, flow, duration, roughness, triangle } = options
  if (n > 57 || width > 500) throw Error('三维求解仅支持局部区域，最大 57² × 28、边长 500 m')
  const lake = options.dam ? reservoir(base, n, width, options.dam) : undefined
  const bed = lake?.bed ?? base
  const dx = width / n,
    area = dx * dx
  const bottom = Math.min(...base)
  const top = Math.max(...bed, lake?.crest ?? -Infinity)
  const dz = Math.max(dx * 0.32, (top - bottom) / 19)
  const size = area * dz
  const stride = n + 2,
    plane = stride * stride,
    count = plane * (levels + 2)
  const field = () => new Float64Array(count)
  const fraction = field()
  const dirs = [1, stride, plane] as const
  const inv = [1 / dx, 1 / dx, 1 / dz] as const
  const velocity = [field(), field(), field()]
  const previous = [field(), field(), field()]
  const type = new Int8Array(count).fill(-1) // -1 solid, 0 interior, 1 open outlet
  const cells = new Int32Array(n * n * levels)
  const columns = new Int32Array(n * n)
  const active = new Int32Array(count)
  const faces = [new Int32Array(count), new Int32Array(count), new Int32Array(count)]
  const faceCount = new Int32Array(3)
  const peak = new Float64Array(n * n),
    arrival = new Float64Array(n * n).fill(-1)
  const h = new Float64Array(n * n)
  let time = 0,
    input = 0,
    initial = 0,
    output = 0,
    stopped = !!lake
  let maxRate = 0,
    wetCount = 0
  const center = (n * n - 1) / 2
  const floor = new Int32Array(n * n)
  function updateBed() {
    for (let j = 0; j < n * n; j++) {
      const height = Math.round((bed[j]! - bottom) / dz)
      for (let k = 0; k < Math.max(floor[j]!, height); k++) {
        type[columns[j]! + k * plane] = k < height ? -1 : 0
      }
      floor[j] = height
    }
  }
  for (let j = 0; j < n * n; j++) {
    const x = j % n,
      y = Math.floor(j / n)
    const first = plane + (y + 1) * stride + x + 1
    columns[j] = first
    for (let k = 0; k < levels; k++) {
      const i = first + k * plane
      cells[k * n * n + j] = i
      type[i] = 0
      if (open && (!lake || lake.downstream(j))) {
        if (x === 0) type[i - 1] = 1
        if (x === n - 1) type[i + 1] = 1
        if (y === 0) type[i - stride] = 1
        if (y === n - 1) type[i + stride] = 1
      }
    }
  }
  updateBed()
  if (lake) {
    for (let j = 0; j < n * n; j++) {
      if (!lake.pool[j]) continue
      for (let k = floor[j]!; k < levels; k++) {
        const i = columns[j]! + k * plane
        fraction[i] = Math.max(0, Math.min(1, (lake.level - bottom) / dz - k))
        initial += fraction[i]! * size
      }
    }
    if (!initial) throw Error('垂向分辨率不足以表示水库，请减小区域或增加水深')
  }

  function record() {
    for (let j = 0; j < n * n; j++) {
      let depth = 0
      for (let k = floor[j]!; k < levels; k++) depth += fraction[columns[j]! + k * plane]! * dz
      h[j] = depth
      peak[j] = Math.max(peak[j]!, depth)
      if (depth >= threshold && arrival[j]! < 0) arrival[j] = time
    }
  }
  record()

  // Only process faces adjacent to water. Each interior face appears once.
  function gather() {
    faceCount.fill(0)
    wetCount = 0
    for (const i of cells) {
      if (fraction[i]! < eps) continue
      if (fraction[i]! >= 0.1) active[wetCount++] = i
      for (let a = 0; a < 3; a++) {
        const d = dirs[a]!
        const list = faces[a]!
        let count = faceCount[a]!
        if (type[i + d] !== -1) list[count++] = i
        if (type[i - d] !== -1 && fraction[i - d]! < eps) list[count++] = i - d
        faceCount[a] = count
      }
    }
  }

  // Upwind momentum predictor on the staggered grid with body force.
  function predict(dt: number) {
    for (let a = 0; a < 3; a++) {
      previous[a]!.set(velocity[a]!)
      velocity[a]!.fill(0)
    }
    for (let a = 0; a < 3; a++) {
      const old = previous[a]!,
        d = dirs[a]!,
        next = velocity[a]!
      for (let f = 0; f < faceCount[a]!; f++) {
        const i = faces[a]![f]!
        const value = old[i]!
        let adv = 0
        for (let b = 0; b < 3; b++) {
          const s = dirs[b]!,
            wind = previous[b]!
          const u =
            b === a ? value : (wind[i]! + wind[i - s]! + wind[i + d]! + wind[i + d - s]!) * 0.25
          const j = u >= 0 ? i - s : i + s
          // Extrapolate into free space, avoiding a spurious drag at the front.
          if (fraction[j]! >= eps || fraction[j + d]! >= eps)
            adv += Math.abs(u) * inv[b]! * (value - old[j]!)
        }
        const drag =
          a !== 2 && (type[i - plane] === -1 || type[i + d - plane] === -1)
            ? (g * roughness ** 2 * Math.abs(value)) / dz ** (4 / 3)
            : 0
        next[i] = (value - dt * (adv + (a === 2 ? g : 0))) / (1 + dt * drag)
      }
    }
  }

  // In-place pressure projection (successive over-relaxation). Solid faces
  // have zero normal flow. Unfilled neighbours act as atmospheric boundaries.
  function project() {
    const [u, v, w] = velocity as [Float64Array, Float64Array, Float64Array]
    const r = 1 / dx,
      s = 1 / dz
    for (let pass = 0; pass < 22; pass++) {
      let residual = 0
      for (let p = 0; p < wetCount; p++) {
        const i = active[pass % 2 ? p : wetCount - 1 - p]!
        const l = +(type[i - 1] !== -1),
          e = +(type[i + 1] !== -1)
        const b = +(type[i - stride] !== -1),
          t = +(type[i + stride] !== -1)
        const down = +(type[i - plane] !== -1),
          up = +(type[i + plane] !== -1)
        const denom = (l + e + b + t) * r * r + (down + up) * s * s
        if (!denom) continue
        const divergence =
          (u[i]! - u[i - 1]! + v[i]! - v[i - stride]!) * r + (w[i]! - w[i - plane]!) * s
        residual = Math.max(residual, Math.abs(divergence))
        const correction = (1.55 * divergence) / denom
        u[i - 1] = u[i - 1]! + l * r * correction
        u[i] = u[i]! - e * r * correction
        v[i - stride] = v[i - stride]! + b * r * correction
        v[i] = v[i]! - t * r * correction
        w[i - plane] = w[i - plane]! + down * s * correction
        w[i] = w[i]! - up * s * correction
      }
      if (residual < 1e-4) break
    }
  }

  // Directionally split, bounded donor-acceptor VOF. Visit downstream
  // cells first so an outgoing flux frees capacity for the next face.
  function transport(dt: number) {
    maxRate = 0
    for (let a = 0; a < 3; a++) {
      const d = dirs[a]!,
        speed = velocity[a]!
      for (const sign of [-1, 1]) {
        for (let p = 0; p < faceCount[a]!; p++) {
          const i = faces[a]![sign > 0 ? faceCount[a]! - 1 - p : p]!
          const rate = speed[i]! * sign * inv[a]!
          if (rate <= 0) continue
          const from = sign > 0 ? i : i + d,
            to = sign > 0 ? i + d : i
          if (type[from] === 1 || fraction[from]! < eps) {
            speed[i] = 0
            continue
          }
          maxRate = Math.max(maxRate, rate)
          const donor = fraction[from]!,
            capacity = 1 - fraction[to]!
          const amount = Math.min(
            donor,
            capacity,
            Math.min(0.45, dt * rate) * Math.min(1, donor * 1.5),
          )
          fraction[from] = donor - amount
          if (type[to] === 1) output += amount * size
          else fraction[to] = fraction[to]! + amount
        }
      }
    }
    if (!Number.isFinite(maxRate)) throw Error('三维速度异常，请减小流量或调整网格')
  }

  function inject(dt: number) {
    if (stopped || time >= duration) return
    const integral = (t: number) => {
      const x = Math.min(1, t / duration)
      return flow * duration * (!triangle ? x : x < 0.5 ? x * x : 0.5 - (1 - x) ** 2)
    }
    const added = integral(time + dt) - integral(time)
    let remaining = added / size
    for (let k = floor[center]!; k < levels - 1 && remaining > 0; k++) {
      const i = columns[center]! + k * plane
      const add = Math.min(1 - fraction[i]!, remaining)
      fraction[i] = fraction[i]! + add
      remaining -= add
    }
    if (remaining > 1e-7) throw Error('水源达到三维网格上限，请降低流量或扩大区域')
    input += added
  }

  function step(limit: number) {
    if (time >= horizon) return
    if (!(limit > 0 && Number.isFinite(limit))) throw Error('无效时间步')
    // A closed, initially still reservoir is an exact equilibrium. End
    // the step at the event instead of letting a frame straddle it.
    if (options.dam && time < options.dam.delay) {
      time = Math.min(horizon, time + Math.min(limit, 0.15), options.dam.delay)
      return
    }
    const dt = Math.min(
      limit,
      horizon - time,
      0.15,
      0.75 / (3 * maxRate + Math.sqrt(g / dz)),
      stopped || time >= duration ? Infinity : (0.5 * size) / flow,
    )
    if (dt < 1e-7 && horizon - time > 1e-6 && limit > 1e-6) throw Error('三维步长过小，请降低流量')
    if (lake && options.dam && time <= options.dam.delay + options.dam.opening + 0.15) {
      lake.update(time + dt * 0.5)
      updateBed()
    }
    inject(dt)
    gather()
    predict(dt)
    project()
    transport(dt)
    time += dt
    record()
  }
  function snapshot(): Frame {
    const data = new Float32Array(n * n * 5)
    const voxels = new Float32Array(cells.length * 4)
    const [u, v, w] = velocity as [Float64Array, Float64Array, Float64Array]
    let downstreamWet = 0,
      stored = 0,
      wet = 0,
      deepest = 0,
      fastest = 0
    for (let j = 0; j < n * n; j++) {
      let east = 0,
        north = 0
      for (let k = floor[j]!; k < levels; k++) {
        const i = columns[j]! + k * plane
        const alpha = fraction[i]!
        if (!alpha) continue
        const p = 4 * (j + k * n * n)
        voxels[p] = alpha
        voxels[p + 1] = 0.5 * (u[i]! + u[i - 1]!)
        voxels[p + 2] = 0.5 * (v[i]! + v[i - stride]!)
        voxels[p + 3] = 0.5 * (w[i]! + w[i - plane]!)
        east += alpha * voxels[p + 1]!
        north += alpha * voxels[p + 2]!
      }
      const depth = h[j]!
      stored += depth * area
      deepest = Math.max(deepest, depth)
      data[j * 5] = depth
      data[j * 5 + 1] = depth ? (east * dz) / depth : 0
      data[j * 5 + 2] = depth ? (north * dz) / depth : 0
      data[j * 5 + 3] = peak[j]!
      data[j * 5 + 4] = arrival[j]!
      if (depth >= threshold) {
        wet += area
        if (lake?.downstream(j)) downstreamWet += area
        fastest = Math.max(fastest, Math.hypot(data[j * 5 + 1]!, data[j * 5 + 2]!))
      }
    }
    return {
      data,
      volume: { voxels, bottom, dz, layers: levels },
      expand: false,
      initial,
      input,
      output,
      stored,
      wet,
      downstreamWet,
      deepest,
      fastest,
      time,
      opening: lake?.update(time) ?? 0,
      wall: lake?.damLine.slice(),
      finished: time >= horizon,
      feeding: !stopped && time < duration,
    }
  }
  return {
    fraction,
    h,
    step,
    snapshot,
    get time() {
      return time
    },
    stop() {
      stopped = true
    },
  }
}

import { type Dam, reservoir } from './reservoir.ts'

export interface Scenario {
  dam?: Dam
  cfd?: boolean
  grow?: boolean
  coarsen?: boolean
  fine?: boolean
  inlet?: { radius: number; velocity: number; bearing: number; ramp: number }
  zone?: { radius: number; roughness: number }
  landscape?: string
  n: number
  width: number
  flow: number
  duration: number
  triangle: boolean
  roughness: number
  open: boolean
  threshold: number
  horizon: number
}

const g = 9.81
const dry = 1e-5
export const maxGrid = 257
export const maxSpacing = 32
type Domain = Pick<Scenario, 'n' | 'width' | 'fine'>

export function gridLimit({ fine }: Domain) {
  return fine ? 513 : maxGrid
}

export function canExpand(domain: Domain, coarsen: boolean) {
  return domain.n < gridLimit(domain) || (coarsen && domain.width * 2 <= maxGrid * maxSpacing)
}

export function nextDomain(domain: Domain) {
  const { n, width } = domain
  if (n === gridLimit(domain)) {
    if (!canExpand(domain, true)) throw Error('已达到最大计算范围')
    return { n, width: width * 2 }
  }
  const next = Math.min(gridLimit(domain), 2 * n - 1)
  return { n: next, width: (width / n) * next }
}

// The grid origin never moves. A doubled cell spacing coincides with every
// second old sample. Only the part outside the old terrain needs new heights.
export function innerIndex(i: number, inner: Domain, outer: Domain) {
  const ratio = outer.n === inner.n ? 2 : 1
  const from = (outer.n - 1) / 2
  const to = (inner.n - 1) / 2
  const x = ((i % outer.n) - from) * ratio + to
  const y = (Math.floor(i / outer.n) - from) * ratio + to
  return x < 0 || y < 0 || x >= inner.n || y >= inner.n ? -1 : y * inner.n + x
}

// In one dimension a new cell spans half a fine cell, a whole cell and
// another half. Tensor-product weights conserve water and both momenta.
export function mergeCells(
  center: number,
  n: number,
  visit: (index: number, weight: number) => void,
) {
  const col = center % n
  for (let y = -1; y <= 1; y++) {
    for (let x = -1; x <= 1; x++) {
      const i = center + y * n + x
      if (i < 0 || i >= n * n || col + x < 0 || col + x >= n) continue
      visit(i, (x ? 0.25 : 0.5) * (y ? 0.25 : 0.5))
    }
  }
}

export function centeredIndex(i: number, from: number, to: number) {
  const offset = (to - from) / 2
  return (Math.floor(i / from) + offset) * to + (i % from) + offset
}

interface Continuation {
  options: Scenario
  bed: Float64Array
  fields: Float64Array[]
  time: number
  input: number
  output: number
  stopped: boolean
}

// Cell centres, south to north. Conserved variables h, hu and hv in SI units.
export function validateGrid(bed: Float64Array, options: Scenario) {
  const { n, width, flow, duration, roughness, threshold, horizon } = options
  const count = n * n
  if (
    !Number.isInteger(n) ||
    n < 3 ||
    n > gridLimit(options) ||
    (options.grow &&
      (options.dam || options.cfd || n < 17 || (width / n) * gridLimit(options) > 10000)) ||
    n % 2 !== 1 ||
    bed.length !== count ||
    !bed.every(Number.isFinite) ||
    !(
      width >= 50 &&
      width <= 10000 &&
      flow >= 0 &&
      flow <= 10000 &&
      duration >= 1 &&
      duration <= horizon &&
      horizon <= 86400 &&
      roughness >= 0 &&
      roughness <= 0.3 &&
      threshold >= 0.001 &&
      threshold <= 5
    )
  )
    throw Error('网格或水动力参数超出范围')
  const { inlet, zone } = options
  if (
    inlet &&
    !(
      inlet.radius >= 0.1 &&
      inlet.radius <= width / 2 &&
      inlet.velocity >= 0 &&
      inlet.velocity <= 30 &&
      inlet.bearing >= 0 &&
      inlet.bearing <= 360 &&
      inlet.ramp >= 0 &&
      inlet.ramp <= duration / 2
    )
  )
    throw Error('请检查出水半径、速度、方位角和启停时长')
  if (
    zone &&
    !(zone.radius > 0 && zone.radius <= 10000 && zone.roughness >= 0 && zone.roughness <= 0.3)
  )
    throw Error('请检查局部糙率与分区半径')
}

// Integrate a circular outlet over cell footprints. Only boundary cells need
// quadrature. Normalization keeps the prescribed volume independent of dx.
function inletWeights(n: number, dx: number, radius: number) {
  const weights = new Float64Array(n * n)
  if (radius <= dx / 2) {
    weights[(n * n - 1) / 2] = 1
    return weights
  }
  const half = (n - 1) / 2
  const r = radius / dx
  let total = 0
  for (let i = 0; i < weights.length; i++) {
    const x = Math.abs((i % n) - half)
    const y = Math.abs(Math.floor(i / n) - half)
    if (Math.max(0, x - 0.5) ** 2 + Math.max(0, y - 0.5) ** 2 >= r * r) continue
    let area = 1
    if ((x + 0.5) ** 2 + (y + 0.5) ** 2 > r * r) {
      area = 0
      for (let a = 0; a < 12; a++)
        for (let b = 0; b < 12; b++)
          if ((x + (a - 5.5) / 12) ** 2 + (y + (b - 5.5) / 12) ** 2 < r * r) area += 1 / 144
    }
    weights[i] = area
    total += area
  }
  for (let i = 0; i < weights.length; i++) weights[i] = weights[i]! / total
  return weights
}

export function plannedVolume({ flow, duration, triangle, inlet }: Scenario) {
  return flow * (triangle ? duration / 2 : duration - (inlet?.ramp ?? 0))
}

export function createFlood(base: Float64Array, options: Scenario, previous?: Continuation) {
  validateGrid(base, options)
  const { n, width, flow, duration, triangle, roughness, open, threshold, horizon } = options
  const count = n * n
  const lake = options.dam ? reservoir(base, n, width, options.dam) : undefined
  const bed = lake?.bed ?? base
  const dx = width / n
  const area = dx * dx
  const { inlet, zone } = options
  const weights = inletWeights(n, dx, inlet?.radius ?? 0)
  const angle = ((inlet?.bearing ?? 0) * Math.PI) / 180
  const east = (inlet?.velocity ?? 0) * Math.sin(angle)
  const north = (inlet?.velocity ?? 0) * Math.cos(angle)
  const friction = new Float64Array(count).fill(g * roughness ** 2)
  if (zone) {
    const half = (n - 1) / 2
    for (let i = 0; i < count; i++)
      if (((i % n) - half) ** 2 + (Math.floor(i / n) - half) ** 2 <= (zone.radius / dx) ** 2)
        friction[i] = g * zone.roughness ** 2
  }
  const field = () => new Float64Array(count)
  const h = field(),
    qx = field(),
    qy = field()
  const dh = field(),
    dqx = field(),
    dqy = field()
  const u = field(),
    v = field()
  const peak = field(),
    arrival = field().fill(-1)
  let time = 0,
    input = 0,
    output = 0
  let stopped = !!lake
  let expand = false
  const canGrow = options.grow && canExpand(options, !!options.coarsen)
  const fields = [h, qx, qy, peak, arrival]
  if (previous) {
    const old = previous.options
    const next = nextDomain(old)
    if (
      !options.grow ||
      !old.grow ||
      !canExpand(old, !!old.coarsen) ||
      n !== next.n ||
      width !== next.width
    )
      throw Error('无效的扩展网格')
    for (let j = 0; j < count; j++) {
      const i = innerIndex(j, old, options)
      if (i < 0) continue
      if (bed[j] !== previous.bed[i]) throw Error('扩展区域的内部高程发生变化')
      if (old.n !== n) {
        for (let k = 0; k < fields.length; k++) fields[k]![j] = previous.fields[k]![i]!
        continue
      }
      mergeCells(i, n, (index, weight) => {
        for (let k = 0; k < 3; k++) {
          fields[k]![j] = fields[k]![j]! + weight * previous.fields[k]![index]!
        }
        peak[j] = Math.max(peak[j]!, previous.fields[3]![index]!)
        const first = previous.fields[4]![index]!
        if (first >= 0 && (arrival[j]! < 0 || first < arrival[j]!)) arrival[j] = first
      })
    }
    time = previous.time
    input = previous.input
    output = previous.output
    stopped = previous.stopped
  }
  let initial = 0
  if (lake) {
    h.set(lake.pool)
    peak.set(h)
    for (let i = 0; i < count; i++) {
      initial += h[i]! * area
      if (h[i]! >= threshold) arrival[i] = 0
    }
  }

  // On a growing domain visit the wetted cells plus one dry neighbour on
  // every side. A finite-volume update cannot propagate any farther in one step.
  const work = options.grow ? new Int32Array(count) : undefined
  const flags = new Uint8Array(work ? count : 0)
  let size = work ? 0 : count
  function enqueue(i: number) {
    if (flags[i]) return
    flags[i] = 1
    work![size++] = i
  }
  function activate(i: number) {
    enqueue(i)
    if (i % n) enqueue(i - 1)
    if (i % n < n - 1) enqueue(i + 1)
    if (i >= n) enqueue(i - n)
    if (i < count - n) enqueue(i + n)
    flags[i] = 2
  }
  if (work) {
    for (let i = 0; i < count; i++) if (weights[i] || h[i]) activate(i)
  }

  function volume(t: number) {
    if (t >= duration) return plannedVolume(options)
    const ramp = triangle ? duration / 2 : (inlet?.ramp ?? 0)
    if (t < ramp) return (flow * t * t) / (2 * ramp)
    if (t > duration - ramp)
      return plannedVolume(options) - (flow * (duration - t) ** 2) / (2 * ramp)
    return flow * (t - ramp / 2)
  }

  // Hydrostatic reconstruction + HLL. Subtract each side's reconstructed
  // pressure from its momentum flux: the original cell pressures cancel
  // between opposite faces, including at a stationary wet/dry shoreline.
  function face(
    a: number,
    b: number,
    normal: Float64Array,
    tangent: Float64Array,
    dn: Float64Array,
    dt: Float64Array,
  ) {
    if (!h[a] && !h[b]) return
    const dz = bed[b]! - bed[a]!
    const l = Math.max(0, h[a]! - Math.max(0, dz))
    const r = Math.max(0, h[b]! + Math.min(0, dz))
    if (!l && !r) return
    const ul = l ? normal[a]! : 0,
      ur = r ? normal[b]! : 0
    const cl = Math.sqrt(g * l),
      cr = Math.sqrt(g * r)
    const sl = Math.min(0, l ? Math.min(ul - cl, ur - cr) : ur - 2 * cr)
    const sr = Math.max(0, r ? Math.max(ul + cl, ur + cr) : ul + 2 * cl)
    const left = (sr * (ul - sl) * l) / (sr - sl),
      right = (sl * (sr - ur) * r) / (sr - sl)
    const mass = left + right
    const pl = 0.5 * g * l * l,
      pr = 0.5 * g * r * r
    const momentum = left * ul + right * ur + (sr * pl - sl * pr) / (sr - sl)
    const shear = left * tangent[a]! + right * tangent[b]!
    dh[a] = dh[a]! - mass
    dh[b] = dh[b]! + mass
    dn[a] = dn[a]! - (momentum - pl)
    dn[b] = dn[b]! + (momentum - pr)
    dt[a] = dt[a]! - shear
    dt[b] = dt[b]! + shear
  }

  // Zero-gradient outward flow; otherwise reflect the normal velocity.
  function edge(i: number, sign: number, normal: Float64Array, dn: Float64Array) {
    const speed = sign * normal[i]!
    if (open && speed > 0 && (!lake || lake.downstream(i))) {
      const flux = speed * h[i]!
      dh[i] = dh[i]! - flux
      dqx[i] = dqx[i]! - flux * u[i]!
      dqy[i] = dqy[i]! - flux * v[i]!
      return flux
    }
    dn[i] = dn[i]! - sign * h[i]! * speed * (speed + Math.abs(speed) + Math.sqrt(g * h[i]!))
    return 0
  }

  function step(limit: number) {
    if (!(limit > 0 && Number.isFinite(limit))) throw Error('无效时间步')
    if (time >= horizon) return
    if (options.dam && time < options.dam.delay) {
      time = Math.min(horizon, time + Math.min(limit, 0.5), options.dam.delay)
      return
    }
    lake?.update(time)
    let maxWave = !stopped && time < duration ? (inlet?.velocity ?? 0) : 0
    const steps = size
    for (let k = 0; k < steps; k++) {
      const i = work ? work[k]! : k
      dh[i] = dqx[i] = dqy[i] = 0
      const depth = h[i]!
      u[i] = depth > dry ? qx[i]! / depth : 0
      v[i] = depth > dry ? qy[i]! / depth : 0
      if (depth)
        maxWave = Math.max(
          maxWave,
          Math.max(Math.abs(u[i]!), Math.abs(v[i]!)) + Math.sqrt(g * depth),
        )
    }
    const injectionLimit =
      !stopped && time < duration ? Math.cbrt(((0.21 * dx) ** 2 * area) / (g * flow)) : Infinity
    const dt = Math.min(limit, 0.5, horizon - time, (0.21 * dx) / maxWave, injectionLimit)
    const fraction = dt / dx
    for (let k = 0; k < steps; k++) {
      const i = work ? work[k]! : k
      if (i % n < n - 1) face(i, i + 1, u, v, dqx, dqy)
      if (i < count - n) face(i, i + n, v, u, dqy, dqx)
    }
    let loss = 0
    for (let j = 0; j < n; j++) {
      loss += edge(j * n, -1, u, dqx) + edge(j * n + n - 1, 1, u, dqx)
      loss += edge(j, -1, v, dqy) + edge(count - n + j, 1, v, dqy)
    }
    output += loss * dx * dt
    const added = stopped ? 0 : volume(time + dt) - volume(time)
    input += added
    time += dt
    for (let k = 0; k < steps; k++) {
      const i = work ? work[k]! : k
      const injected = (added * weights[i]!) / area
      const depth = h[i]! + fraction * dh[i]! + injected
      if (!Number.isFinite(depth) || depth < -1e-9)
        throw Error('数值异常，请降低流量或增大网格间距')
      h[i] = Math.max(0, depth)
      if (work && depth > 0 && flags[i] !== 2) activate(i)
      if (depth > dry) {
        // Stop before the front reaches an artificial outlet, even at 120x.
        if (canGrow && (i < 6 * n || i >= count - 6 * n || i % n < 6 || i % n >= n - 6))
          expand = true
        const x = qx[i]! + fraction * dqx[i]! + injected * east,
          y = qy[i]! + fraction * dqy[i]! + injected * north
        const drag = 1 + (dt * friction[i]! * Math.sqrt(x * x + y * y)) / depth ** (7 / 3)
        qx[i] = x / drag
        qy[i] = y / drag
      } else qx[i] = qy[i] = 0
      if (depth > peak[i]!) peak[i] = depth
      if (depth >= threshold && arrival[i]! < 0) arrival[i] = time
    }
  }

  function snapshot() {
    // Two packed attributes: h, u, v, peak and first crossing time.
    const data = new Float32Array(count * 5)
    let downstreamWet = 0,
      wet = 0,
      stored = 0,
      deepest = 0,
      fastest = 0
    for (let i = 0; i < count; i++) {
      const depth = h[i]!
      stored += depth * area
      deepest = Math.max(deepest, depth)
      data[5 * i] = depth
      data[5 * i + 1] = depth ? qx[i]! / depth : 0
      data[5 * i + 2] = depth ? qy[i]! / depth : 0
      data[5 * i + 3] = peak[i]!
      data[5 * i + 4] = arrival[i]!
      if (depth >= threshold) {
        wet += area
        if (lake?.downstream(i)) downstreamWet += area
        fastest = Math.max(fastest, Math.hypot(data[5 * i + 1]!, data[5 * i + 2]!))
      }
    }
    return {
      expand: expand && time < horizon,
      time,
      input,
      output,
      stored,
      wet,
      downstreamWet,
      deepest,
      fastest,
      data,
      initial,
      opening: lake?.update(time) ?? 0,
      wall: lake?.damLine.slice(),
      volume: undefined as Volume | undefined,
      finished: time >= horizon,
      feeding: !stopped && flow > 0 && time < duration,
    }
  }
  return {
    h,
    qx,
    qy,
    step,
    snapshot,
    get expanding() {
      return expand && time < horizon
    },
    checkpoint(): Continuation {
      return { options, bed, fields, time, input, output, stopped }
    },
    get time() {
      return time
    },
    stop() {
      stopped = true
    },
  }
}

export type Frame = ReturnType<ReturnType<typeof createFlood>['snapshot']>
export interface Volume {
  voxels: Float32Array
  bottom: number
  dz: number
  layers: number
}

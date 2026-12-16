import assert from 'node:assert/strict'

import { createFoam } from '../src/modules/experiments/flood/foam.ts'
import { demoHeight } from '../src/modules/experiments/flood/landscape.ts'
import { createPlayback } from '../src/modules/experiments/flood/playback.ts'
import {
  canExpand,
  centeredIndex,
  createFlood,
  maxGrid,
  nextDomain,
  plannedVolume,
} from '../src/modules/experiments/flood/solver.ts'
import { createVolume } from '../src/modules/experiments/flood/volume.ts'

const options = {
  n: 65,
  width: 650,
  flow: 0,
  duration: 60,
  horizon: 180,
  open: false,
  triangle: false,
  roughness: 0.035,
  threshold: 0.05,
}
const { n } = options
const flat = new Float64Array(n * n)
const center = (flat.length - 1) / 2
function run(model, t) {
  while (model.time < t) model.step(t - model.time)
  const frame = model.snapshot()
  assert.ok(frame.data.every(Number.isFinite))
  assert.ok(model.h.every((value) => value >= 0))
  return frame
}
const bed = flat.map((_, i) => Math.sin(i * 0.4) + 0.02 * (i % n))
const lake = createFlood(bed, options)
lake.h.set(bed.map((z) => Math.max(0, 1 - z)))
assert.ok(run(lake, 20).fastest < 1e-10)

for (const open of [true, false]) {
  const model = createFlood(flat, { ...options, open, flow: 350, triangle: true, roughness: 0 })
  const frame = run(model, 180)
  assert.ok(Math.abs(frame.input - 10500) < 1e-7)
  assert.ok(Math.abs(frame.input - frame.output - frame.stored) < 1e-7)
  assert.equal(frame.output > 0, open)
  assert.ok(frame.data[5 * center + 4] < frame.data[5 * (center + 4) + 4])
  assert.ok(Math.abs(model.h[center + 7] - model.h[center - 7 * n]) < 1e-10)
}
const slope = flat.map((_, i) => Math.floor(i / n) * 0.4)
const pulse = createFlood(slope, { ...options, flow: 100 })
run(pulse, 30)
pulse.stop()
const stopped = run(pulse, 60)
assert.equal(stopped.input, 3000)
assert.ok(stopped.data[(center - 5 * n) * 5 + 4] > 0)
assert.equal(stopped.data[(center + 5 * n) * 5 + 4], -1)
assert.ok(Math.abs(stopped.stored - 3000) < 1e-7)

// Ritter dry-bed dam break, before the rarefaction reaches either end.
const size = 161
const dam = createFlood(new Float64Array(size * size), {
  ...options,
  n: size,
  width: size,
  roughness: 0,
})
for (let i = 0; i < size * size; i++) if (i % size < 80) dam.h[i] = 1
run(dam, 10)
const c = Math.sqrt(9.81)
let error = 0
for (let i = 0; i < size; i++) {
  const x = i + 0.5 - 80
  const exact = Math.min(1, Math.max(0, 2 * c - x / 10) ** 2 / (9 * 9.81))
  error += Math.abs(dam.h[80 * size + i] - exact)
}
console.log('Ritter MAE (m)', error / size)
assert.ok(error / size < 0.025)
assert.throws(() => createFlood(flat, { ...options, width: NaN }))
assert.throws(() => createFlood(flat.fill(NaN), options))

const local = { ...options, n: 25, width: 75, horizon: 30, duration: 8, flow: 18 }
const floor = new Float64Array(local.n ** 2)
const middle = (floor.length - 1) / 2
for (const solver of [createVolume, createFlood]) {
  for (const [upstream, stride] of Object.entries({ north: 25, south: -25, east: 1, west: -1 })) {
    const breach = solver(floor, {
      ...local,
      open: true,
      dam: { upstream, head: 6, gap: 15, delay: 2, opening: 2 },
    })
    const before = run(breach, 2)
    assert.equal(before.input, 0)
    assert.equal(before.output, 0)
    assert.equal(before.fastest, 0)
    assert.equal(before.downstreamWet, 0)
    assert.ok(Math.abs(before.initial - 25 * 12 * 9 * 6) < 1e-6)
    assert.equal(before.data[(middle - stride) * 5 + 4], -1)
    assert.equal(before.data[(middle + stride) * 5 + 4], 0)
    const advancing = run(breach, 3)
    assert.equal(advancing.opening, 0.5)
    assert.ok(advancing.wall[12] > 0 && advancing.wall[12] < advancing.wall[0])
    const after = run(breach, 7)
    assert.equal(after.wall[12], 0)
    assert.ok(after.downstreamWet > 0)
    assert.ok(after.data[(middle - stride) * 5 + 4] >= 2)
    assert.ok(Math.abs(after.stored + after.output - before.initial) < 1e-6)
    if (after.volume) {
      assert.ok(after.volume.voxels.every(Number.isFinite))
      assert.ok(breach.fraction.every((v) => v >= 0 && v <= 1))
      assert.ok(after.volume.voxels.some((v, i) => i % 4 === 3 && Math.abs(v) > 0.01))
    }
  }
}
const point = createVolume(floor, local)
const release = run(point, 3)
point.stop()
const ended = run(point, 5)
assert.ok(Math.abs(release.input - 54) < 1e-7)
assert.ok(Math.abs(ended.stored - release.input) < 1e-7)
assert.ok(ended.wet > 9)

// The local VOF point source starts dry, advances downhill first,
// then continues routing the released volume after the supply cuts off.
const preview = {
  ...local,
  n: 33,
  width: 96,
  duration: 20,
  horizon: 60,
  flow: 24,
  cfd: true,
  open: true,
  landscape: 'valley',
}
const valley = new Float64Array(preview.n ** 2).map((_, i) =>
  demoHeight(((i % 33) - 16) / 33, (Math.floor(i / 33) - 16) / 33, preview),
)
const source = (valley.length - 1) / 2
const demo = createVolume(valley, preview)
assert.equal(demo.snapshot().wet, 0)
const first = run(demo, 1)
assert.ok(first.feeding && first.wet > 0)
assert.ok(first.data[source * 5] > preview.threshold)
const front = run(demo, 8)
const downhill = front.data[(source - 4 * preview.n) * 5 + 4]
const uphill = front.data[(source + 4 * preview.n) * 5 + 4]
assert.ok(front.wet > first.wet && downhill > 0 && (uphill < 0 || downhill < uphill))
const cutoff = run(demo, preview.duration)
assert.equal(cutoff.feeding, false)
const draining = run(demo, 25)
assert.ok(Math.abs(draining.input - preview.flow * preview.duration) < 1e-6)
assert.ok(draining.output > cutoff.output)
assert.ok(Math.abs(draining.input - draining.stored - draining.output) < 1e-6)

// A fixed large domain and two successive extensions must route the
// same release. Keep the original terrain samples exactly, including the
// gauging site, and compare every saved field at the handoff.
const automatic = {
  ...preview,
  grow: true,
  cfd: false,
  n: 65,
  width: 260,
  flow: 48,
  duration: 180,
  horizon: 600,
}
const fullBed = new Float64Array(maxGrid ** 2).map((_, i) =>
  demoHeight(((i % maxGrid) - 128) / 65, (Math.floor(i / maxGrid) - 128) / 65, automatic),
)
const terrain = (size) =>
  new Float64Array(size ** 2).map((_, i) => fullBed[centeredIndex(i, size, maxGrid)])
let growing = createFlood(terrain(65), automatic)
let gauge = (65 ** 2 - 1) / 2 - 4 * 65
for (const size of [65, 129]) {
  while (!growing.expanding && growing.time < 180) growing.step(180 - growing.time)
  const before = growing.snapshot()
  assert.ok(before.expand && before.output === 0)
  const state = growing.checkpoint()
  const next = { ...state.options, ...nextDomain(state.options) }
  const heights = terrain(next.n)
  const changed = heights.slice()
  changed[(changed.length - 1) / 2] += 1
  assert.throws(() => createFlood(changed, next, state))
  growing = createFlood(heights, next, state)
  const after = growing.snapshot()
  assert.equal(after.time, before.time)
  assert.equal(after.stored, before.stored)
  assert.equal(after.input, before.input)
  for (let i = 0; i < size ** 2; i++) {
    const j = centeredIndex(i, size, next.n)
    for (let k = 0; k < 5; k++) assert.equal(before.data[5 * i + k], after.data[5 * j + k])
  }
  gauge = centeredIndex(gauge, size, next.n)
}
const expanded = run(growing, 180)
assert.equal(expanded.expand, false)
assert.equal(gauge, (maxGrid ** 2 - 1) / 2 - 4 * maxGrid)
assert.ok(expanded.data[5 * gauge + 4] > 0)
assert.ok(Math.abs(expanded.input - expanded.output - expanded.stored) < 1e-6)
assert.equal(expanded.input, 8640)
assert.equal(expanded.feeding, false)
const full = createFlood(fullBed, { ...automatic, n: maxGrid, width: maxGrid * 4 })
const direct = run(full, 180)
assert.equal(expanded.wet, direct.wet)
assert.ok(expanded.data.every((v, i) => Math.abs(v - direct.data[i]) < 1e-4))
assert.throws(() => createFlood(terrain(65), { ...automatic, cfd: true }))
assert.throws(() => createFlood(terrain(65), { ...automatic, width: 3000 }))

// A steep, high-discharge release used to be lost at 128 m from the source.
// With range extension enabled the advancing front must cross that line.
const steep = { ...automatic, n: maxGrid, width: maxGrid, flow: 480, coarsen: true }
const hillside = (dx) =>
  new Float64Array(maxGrid ** 2).map(
    (_, i) => 4600 + dx * (0.75 * (Math.floor(i / maxGrid) - 128) + 0.5 * ((i % maxGrid) - 128)),
  )
let reach = createFlood(hillside(1), steep)
while (!reach.expanding && reach.time < 30) reach.step(30 - reach.time)
assert.ok(reach.expanding)
assert.equal(canExpand(steep, false), false)
assert.equal(canExpand(steep, true), true)
const sum = (values) => values.reduce((total, value) => total + value, 0)
const state = reach.checkpoint()
const beforeMerge = reach.snapshot()
const wider = { ...steep, ...nextDomain(steep) }
reach = createFlood(hillside(2), wider, state)
const afterMerge = reach.snapshot()
assert.equal(afterMerge.time, beforeMerge.time)
assert.equal(afterMerge.input, beforeMerge.input)
assert.equal(afterMerge.output, beforeMerge.output)
for (const [i, field] of [reach.h, reach.qx, reach.qy].entries()) {
  assert.ok(Math.abs(4 * sum(field) - sum(state.fields[i])) < 1e-6)
}
const j = ((maxGrid ** 2 - 1) / 2) * 5
assert.equal(afterMerge.data[j + 3], beforeMerge.data[j + 3])
assert.equal(afterMerge.data[j + 4], beforeMerge.data[j + 4])
const beyond = run(reach, 27.83)
assert.ok(reach.h.some((h, i) => h >= 0.05 && Math.floor(i / maxGrid) < 64))
assert.ok(Math.abs(beyond.stored - beyond.input) < 1e-6)
assert.equal(canExpand({ n: maxGrid, width: 8224 }, true), false)
assert.throws(() => nextDomain({ n: maxGrid, width: 8224 }))

// Tracer transport uses accepted simulation seconds, survives growth and
// disappears on dry cells without altering the underlying hydraulic data.
const tracer = createFoam(5, 1)
const stream = new Float32Array(25 * 5)
for (let i = 0; i < 25; i++) {
  stream[5 * i] = 0.25
  stream[5 * i + 1] = 1
}
const sample = { data: stream, time: 1, feeding: true, wall: undefined }
assert.equal(tracer.update(sample)[12], 1)
const carried = tracer.update({ ...sample, time: 2, feeding: false })
assert.ok(carried[13] > 0 && carried[13] < 1)
assert.equal(carried[12], 0)
const larger = createFoam(9, 1, tracer.state)
assert.equal(larger.state.amount[41], carried[13])
stream.fill(0)
assert.ok(tracer.update({ ...sample, time: 3 }).every((value) => value === 0))

assert.throws(() => createVolume(floor, { ...local, width: 600 }))
assert.throws(() =>
  createVolume(floor, {
    ...local,
    dam: { head: 8, gap: 1, delay: 1, opening: 3, upstream: 'north' },
  }),
)
for (const cfd of [true, false]) {
  for (const landscape of ['tank', 'steps', 'blocks', 'valley']) {
    const config = { ...local, cfd, landscape, open: true }
    const scene = floor.map((_, i) =>
      demoHeight(((i % 25) - 12) / 25, (Math.floor(i / 25) - 12) / 25, config),
    )
    for (const dam of [undefined, { upstream: 'north', head: 6, gap: 15, delay: 1, opening: 0 }]) {
      const model = (cfd ? createVolume : createFlood)(scene, { ...config, dam })
      const result = run(model, 5)
      assert.ok(result.wet > 0)
      if (dam) assert.ok(result.downstreamWet > 0)
      assert.ok(Math.abs(result.initial + result.input - result.output - result.stored) < 1e-6)
    }
  }
}
// Keep a physical outlet fixed across resolutions. The former point cell
// varied by a factor of more than two between the 2 and 8 metre grids.
const inlet = { radius: 6, velocity: 0, bearing: 180, ramp: 0 }
const depths = []
for (const dx of [2, 4, 8]) {
  const config = { ...automatic, width: 65 * dx, inlet }
  const model = createFlood(new Float64Array(65 ** 2), config)
  const result = run(model, 30)
  depths.push(result.deepest)
  assert.ok(Math.abs(result.stored - 1440) < 1e-6)
  assert.equal(result.output, 0)
  assert.ok(Math.abs(model.h[center + 2] - model.h[center - 2 * n]) < 1e-10)
}
assert.ok(Math.max(...depths) / Math.min(...depths) < 1.06)
console.log(
  'Outlet depths at 2/4/8 m',
  depths.map((v) => v.toFixed(3)),
)

const jet = { ...automatic, roughness: 0, inlet: { ...inlet, velocity: 3, bearing: 90, ramp: 2 } }
const plane = new Float64Array(n ** 2)
const east = createFlood(plane, jet)
const initialJet = run(east, 0.1)
assert.ok(Math.abs(initialJet.input - 0.12) < 1e-9)
assert.equal(east.h.filter((h) => h > 0).length, 9)
assert.ok(Math.abs(sum(east.qx) * 16 - initialJet.input * 3) < 1e-8)
assert.ok(Math.abs(sum(east.qy)) < 1e-9)
run(east, 4)
assert.ok(east.h[center + 3] > east.h[center - 3])
const rough = createFlood(plane, { ...jet, zone: { radius: 10, roughness: 0.12 } })
run(rough, 4)
assert.ok(sum(rough.qx) < sum(east.qx))
for (const triangle of [false, true]) {
  const config = { ...jet, duration: 10, triangle }
  const total = triangle ? 240 : 384
  const result = run(createFlood(plane, config), 12)
  assert.equal(plannedVolume(config), total)
  assert.ok(Math.abs(result.stored - total) < 1e-6)
}
for (const invalid of [{ radius: -1 }, { velocity: Infinity }, { bearing: NaN }, { ramp: 91 }])
  assert.throws(() => createFlood(plane, { ...jet, inlet: { ...inlet, ...invalid } }))
assert.throws(() => createFlood(plane, { ...jet, zone: { radius: 20, roughness: -1 } }))

const precise = { ...jet, fine: true, n: 257, width: 1028, coarsen: true }
const near = createFlood(new Float64Array(257 ** 2), precise)
run(near, 1)
const far = { ...precise, ...nextDomain(precise) }
assert.equal(far.n, 513)
assert.equal(far.width / far.n, 4)
const extended = createFlood(new Float64Array(513 ** 2), far, near.checkpoint())
assert.equal(near.snapshot().deepest, extended.snapshot().deepest)
const wide = { ...far, ...nextDomain(far) }
assert.equal(wide.width / wide.n, 8)
const merged = createFlood(new Float64Array(513 ** 2), wide, extended.checkpoint())
const continued = run(merged, 3)
assert.ok(Math.abs(continued.stored - 96) < 1e-6)

const clock = createPlayback()
clock.push(0, 1, 0, false)
clock.push(0.4, 1, 10, true)
assert.equal(clock.push(0.4, 2, 110, true), false)
assert.equal(clock.blend, 0.25)
clock.tick(160)
assert.equal(clock.time, 0.2)
clock.settle()
assert.equal(clock.blend, 1)
clock.push(1, 1, 300, false)
assert.equal(clock.time, 1)
assert.ok(tracer.state.damp[12] > 0 && tracer.state.damp[12] < 1)
assert.equal(larger.state.damp[40], 1)
tracer.update({ ...sample, time: 300 })
assert.ok(tracer.state.damp[12] < 0.01)
console.log('Flood regression passed')

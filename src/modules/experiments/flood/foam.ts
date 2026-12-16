import { type Frame, innerIndex, mergeCells } from './solver.ts'

export interface Foam {
  n: number
  width: number
  time: number
  amount: Float32Array
  damp: Float32Array
}

// A passive visual tracer. It never changes the water balance or the
// inundation fields. Backtrace through the horizontal velocity field.
export function createFoam(n: number, dx: number, previous?: Foam, radius = 0) {
  let scratch: Float32Array = new Float32Array(n * n)
  const state: Foam = {
    n,
    width: dx * n,
    time: previous?.time ?? 0,
    amount: new Float32Array(n * n),
    damp: new Float32Array(n * n),
  }
  if (previous) {
    for (let i = 0; i < n * n; i++) {
      const old = innerIndex(i, previous, state)
      if (old < 0) continue
      if (n !== previous.n) {
        state.amount[i] = previous.amount[old]!
        state.damp[i] = previous.damp[old]!
      } else
        mergeCells(old, n, (index, weight) => {
          state.amount[i] = state.amount[i]! + previous.amount[index]! * weight
          state.damp[i] = state.damp[i]! + previous.damp[index]! * weight
        })
    }
  }
  function update(
    { data, time, feeding, wall }: Pick<Frame, 'data' | 'time' | 'feeding' | 'wall'>,
    strength = 1,
  ) {
    const dt = time - state.time
    if (dt <= 0) return state.amount
    const decay = Math.exp(-dt / 4.5)
    const drying = Math.exp(-dt / 45)
    const half = (n - 1) / 2
    const old = state.amount
    scratch.fill(0)
    for (let i = 0; i < old.length; i++) {
      const j = 5 * i
      const depth = data[j]!
      state.damp[i] = Math.max(state.damp[i]! * drying, Math.min(1, depth / 0.04))
      if (depth < 0.012) continue
      const u = data[j + 1]!
      const v = data[j + 2]!
      const x = (i % n) - (dt * u) / dx
      const y = Math.floor(i / n) - (dt * v) / dx
      let carried = 0
      if (x >= 0 && y >= 0 && x < n - 1 && y < n - 1) {
        const a = Math.floor(y) * n + Math.floor(x)
        const fx = x % 1
        const fy = y % 1
        carried =
          (1 - fy) * ((1 - fx) * old[a]! + fx * old[a + 1]!) +
          fy * ((1 - fx) * old[a + n]! + fx * old[a + n + 1]!)
      }
      const r2 = ((i % n) - half) ** 2 + (Math.floor(i / n) - half) ** 2
      const inlet = !wall && feeding && r2 <= (radius / dx) ** 2
      // Persistent whitewater in fast shallow reaches and converging flows.
      const energy = u * u + v * v
      const fr2 = energy / (9.81 * depth)
      let compression = 0
      if (i >= n && i < old.length - n && i % n && i % n < n - 1)
        compression = Math.max(
          0,
          (data[j - 4]! - data[j + 6]! + data[j - 5 * n + 2]! - data[j + 5 * n + 2]!) / (2 * dx),
        )
      const generated =
        Math.min(0.8, Math.max(0, fr2 - 0.8) * 0.18 + compression * 0.6) * Math.min(1, energy / 4)
      scratch[i] = Math.max(inlet ? strength : 0, generated, carried * decay)
    }
    state.time = time
    state.amount = scratch
    scratch = old
    return state.amount
  }
  return { state, update }
}

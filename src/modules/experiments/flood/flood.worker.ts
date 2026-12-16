import { createFlood, nextDomain, type Scenario } from './solver'
import { createVolume } from './volume'

type Request =
  | { bed: Float64Array; options: Scenario }
  | { extend: Float64Array }
  | { seconds: number; stop: boolean }
let model: ReturnType<typeof createFlood | typeof createVolume>
let horizon = 0
let target = 0
let stopped = false
self.onmessage = ({ data }: MessageEvent<Request>) => {
  try {
    if ('bed' in data) {
      model = (data.options.cfd ? createVolume : createFlood)(data.bed, data.options)
      horizon = data.options.horizon
      target = 0
      stopped = false
    } else if ('extend' in data) {
      if (!('checkpoint' in model) || !model.expanding) throw Error('当前计算无需扩展')
      const state = model.checkpoint()
      model = createFlood(data.extend, { ...state.options, ...nextDomain(state.options) }, state)
      target = model.time
    } else {
      const cutoff = data.stop && !stopped
      if (cutoff) {
        model.stop()
        stopped = true
      }
      target = Math.min(horizon, model.time + data.seconds, target + data.seconds)
      // While playback catches up, acknowledge without packing the same
      // hydraulic fields again. An expansion retry still needs its snapshot.
      if (!cutoff && model.time >= target && 'expanding' in model && !model.expanding) {
        self.postMessage(null)
        return
      }
      const deadline = performance.now() + 35
      // Playback changes scheduling, never the solver's CFL step.
      while (
        model.time < target &&
        performance.now() < deadline &&
        !('expanding' in model && model.expanding)
      ) {
        model.step(horizon - model.time)
      }
    }
    const frame = model.snapshot()
    const transfer: Transferable[] = [frame.data.buffer]
    if (frame.volume) transfer.push(frame.volume.voxels.buffer)
    self.postMessage(frame, { transfer })
  } catch (error) {
    self.postMessage({ error: String(error) })
  }
}

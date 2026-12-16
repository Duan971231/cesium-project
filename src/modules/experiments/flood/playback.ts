// The solver can advance past its requested time in one CFL step. A repeated
// snapshot changes the playback rate but must not restart the transition.
export function createPlayback() {
  let start = 0
  let end = -1
  let shown = 0
  let rate = 1
  let last = 0
  function tick(now: number) {
    shown = Math.min(end, shown + Math.max(0, now - last) * rate * 0.001)
    last = now
  }
  return {
    tick,
    push(time: number, speed: number, now: number, animate: boolean) {
      tick(now)
      rate = speed
      if (time === end) return false
      start = animate && end >= 0 ? end : time
      shown = start
      end = time
      return true
    },
    settle() {
      shown = end
    },
    get blend() {
      return end > start ? (shown - start) / (end - start) : 1
    },
    get time() {
      return shown
    },
  }
}

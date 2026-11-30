import type { Scene } from 'cesium'

export function animateScene(scene: Scene, update: (deltaSeconds: number) => void) {
  let frame: number | undefined
  let previous: number | undefined
  let running = false

  function tick(now: number) {
    frame = undefined
    if (!running || scene.isDestroyed()) return
    const deltaSeconds = previous === undefined ? 0 : Math.min(0.1, (now - previous) / 1000)
    previous = now
    update(deltaSeconds)
    if (scene.isDestroyed()) return
    scene.requestRender()
    if (running && frame === undefined) frame = requestAnimationFrame(tick)
  }

  return (enabled: boolean) => {
    if (running === enabled) return
    running = enabled
    previous = undefined
    if (enabled && !scene.isDestroyed()) frame = requestAnimationFrame(tick)
    else if (frame !== undefined) {
      cancelAnimationFrame(frame)
      frame = undefined
    }
  }
}

import type { Viewer } from 'cesium'

import type { DemoControl } from './demoTypes'

type Cancel = () => void
type Result = Cancel | { cancel: Cancel; controls: DemoControl[] }
export type DemoLoader = () => Promise<{
  default: (viewer: Viewer, signal: AbortSignal) => Result | Promise<Result>
}>

/** 每个面板只运行一个示例。切换时取消旧任务，迟到的异步结果也要释放。 */
export function createDemoManager() {
  let current: AbortController | undefined
  let cancel: Cancel | undefined

  function release(dispose?: Cancel) {
    try {
      dispose?.()
    } catch (error) {
      console.error('示例资源释放失败', error)
    }
  }

  function stop() {
    const previous = current
    const dispose = cancel
    current = undefined
    cancel = undefined
    previous?.abort()
    release(dispose)
  }

  async function start(viewer: Viewer, load: DemoLoader) {
    stop()
    const task = new AbortController()
    current = task
    const { signal } = task
    try {
      const module = await load()
      if (signal.aborted) return
      if (viewer.isDestroyed()) throw new Error('地图已销毁')
      const result = await module.default(viewer, signal)
      const dispose = typeof result === 'function' ? result : result.cancel
      if (signal.aborted || viewer.isDestroyed()) {
        release(dispose)
        return
      }
      cancel = dispose
      return typeof result === 'function' ? [] : result.controls
    } catch (error) {
      if (signal.aborted) return
      stop()
      throw error
    }
  }

  return {
    start,
    stop,
    get signal() {
      return current?.signal
    },
  }
}

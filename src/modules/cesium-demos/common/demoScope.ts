import { type Entity, PrimitiveCollection, type Viewer } from 'cesium'

/** 只登记本次示例创建的资源，不能清空共享 Viewer。 */
export function demoScope(viewer: Viewer, signal?: AbortSignal) {
  if (!viewer || viewer.isDestroyed()) throw new Error('需要有效的 Viewer')
  signal?.throwIfAborted()
  const cleanups: (() => void)[] = []
  let stopped = false
  function own(clean: () => void) {
    if (stopped) clean()
    else cleanups.push(clean)
  }
  function cancel() {
    if (stopped) return
    stopped = true
    signal?.removeEventListener('abort', cancel)
    for (const clean of cleanups.reverse()) {
      try {
        clean()
      } catch (error) {
        console.error('清理示例失败', error)
      }
    }
    cleanups.length = 0
    if (!viewer.isDestroyed()) viewer.scene.requestRender()
  }
  signal?.addEventListener('abort', cancel, { once: true })
  function check() {
    signal?.throwIfAborted()
    if (stopped || viewer.isDestroyed()) throw new Error('示例已结束')
  }
  function addEntity(options: Entity | Entity.ConstructorOptions) {
    check()
    const entity = viewer.entities.add(options)
    own(() => {
      if (!viewer.isDestroyed()) viewer.entities.remove(entity)
    })
    return entity
  }
  function primitives(ground = false) {
    check()
    const parent = ground ? viewer.scene.groundPrimitives : viewer.scene.primitives
    const group = parent.add(new PrimitiveCollection())
    own(() => {
      if (!viewer.isDestroyed()) parent.remove(group)
    })
    return group
  }
  return { own, cancel, check, addEntity, primitives }
}

/** 时间轴示例退出时恢复共享时钟和跟踪目标。 */
export function preserveClock(viewer: Viewer) {
  const clock = viewer.clock
  const tracked = viewer.trackedEntity
  const previous = {
    startTime: clock.startTime.clone(),
    stopTime: clock.stopTime.clone(),
    currentTime: clock.currentTime.clone(),
    multiplier: clock.multiplier,
    clockRange: clock.clockRange,
    clockStep: clock.clockStep,
    shouldAnimate: clock.shouldAnimate,
  }
  const renderMode = viewer.scene.requestRenderMode
  viewer.scene.requestRenderMode = false
  return () => {
    if (viewer.isDestroyed()) return
    viewer.trackedEntity = tracked
    Object.assign(clock, previous)
    viewer.scene.requestRenderMode = renderMode
  }
}

import type { DataSource, Entity, Viewer } from 'cesium'

export function checkViewer(viewer: Viewer, signal?: AbortSignal) {
  signal?.throwIfAborted()
  if (viewer.isDestroyed()) throw new DOMException('The viewer was destroyed.', 'AbortError')
}

export async function attachDataSource<T extends DataSource>(
  viewer: Viewer,
  dataSource: T,
  signal?: AbortSignal,
) {
  checkViewer(viewer, signal)
  const collection = viewer.dataSources
  try {
    await collection.add(dataSource)
    checkViewer(viewer, signal)
    if (!collection.contains(dataSource))
      throw new DOMException('The layer was removed.', 'AbortError')
  } catch (error) {
    if (!collection.isDestroyed()) collection.remove(dataSource, true)
    throw error
  }

  viewer.scene.requestRender()
  let destroyed = false
  return {
    dataSource,
    contains(entity: Entity) {
      return !destroyed && dataSource.entities.contains(entity)
    },
    setVisible(visible: boolean) {
      if (destroyed || viewer.isDestroyed() || dataSource.show === visible) return
      dataSource.show = visible
      viewer.scene.requestRender()
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      if (!collection.isDestroyed()) collection.remove(dataSource, true)
      if (!viewer.isDestroyed()) viewer.scene.requestRender()
    },
  }
}

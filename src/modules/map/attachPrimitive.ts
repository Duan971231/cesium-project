import type { Scene } from 'cesium'

interface ScenePrimitive {
  show: boolean
  isDestroyed(): boolean
  destroy(): unknown
}

export function attachPrimitive<T extends ScenePrimitive>(scene: Scene, primitive: T) {
  const collection = scene.primitives
  collection.add(primitive)
  scene.requestRender()
  return {
    primitive,
    setVisible(visible: boolean) {
      if (primitive.isDestroyed() || scene.isDestroyed()) return
      primitive.show = visible
      scene.requestRender()
    },
    destroy() {
      if (primitive.isDestroyed()) return
      if (!scene.isDestroyed()) {
        collection.remove(primitive)
        scene.requestRender()
      }
      if (!primitive.isDestroyed()) primitive.destroy()
    },
  }
}

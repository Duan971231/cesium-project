import { type ImageryProvider, type Scene, WebMapTileServiceImageryProvider } from 'cesium'

export function addImageryOverlay(scene: Scene, provider: ImageryProvider, opacity = 1) {
  const layers = scene.imageryLayers
  const layer = layers.addImageryProvider(provider)
  layer.alpha = Number.isFinite(opacity) ? Math.max(0, Math.min(1, opacity)) : 1
  scene.requestRender()

  function update(callback: () => void) {
    if (scene.isDestroyed() || !layers.contains(layer)) return
    callback()
    scene.requestRender()
  }

  return {
    layer,
    setOpacity(value: number) {
      if (!Number.isFinite(value)) return
      update(() => (layer.alpha = Math.max(0, Math.min(1, value))))
    },
    setVisible(visible: boolean) {
      update(() => (layer.show = visible))
    },
    move(direction: 'up' | 'down') {
      update(() => (direction === 'up' ? layers.raise(layer) : layers.lower(layer)))
    },
    destroy() {
      update(() => layers.remove(layer, true))
    },
  }
}

export function addWmtsOverlay(
  scene: Scene,
  options: WebMapTileServiceImageryProvider.ConstructorOptions,
  opacity = 1,
) {
  return addImageryOverlay(scene, new WebMapTileServiceImageryProvider(options), opacity)
}

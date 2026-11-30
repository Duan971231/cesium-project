import {
  Cesium3DTileset,
  type Cesium3DTileStyle,
  type CustomShader,
  type Resource,
  type Scene,
} from 'cesium'

import { attachPrimitive } from '@/modules/map/attachPrimitive'

export async function addTileset(
  scene: Scene,
  url: string | Resource,
  { signal, ...options }: Cesium3DTileset.ConstructorOptions & { signal?: AbortSignal } = {},
) {
  signal?.throwIfAborted()
  if (scene.isDestroyed()) throw new DOMException('The scene was destroyed.', 'AbortError')
  const tileset = await Cesium3DTileset.fromUrl(url, options)
  if (signal?.aborted || scene.isDestroyed()) {
    tileset.destroy()
    signal?.throwIfAborted()
    throw new DOMException('The scene was destroyed.', 'AbortError')
  }
  const handle = attachPrimitive(scene, tileset)
  return {
    ...handle,
    setStyle(style: Cesium3DTileStyle | undefined) {
      if (tileset.isDestroyed() || scene.isDestroyed()) return
      tileset.style = style
      scene.requestRender()
    },
    setShader(shader: CustomShader | undefined) {
      if (tileset.isDestroyed() || scene.isDestroyed()) return
      tileset.customShader = shader
      scene.requestRender()
    },
  }
}

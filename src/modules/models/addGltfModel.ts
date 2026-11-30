import {
  type Cartesian3,
  HeadingPitchRoll,
  type Matrix4,
  Model,
  type Resource,
  type Scene,
  Transforms,
} from 'cesium'

import { attachPrimitive } from '@/modules/map/attachPrimitive'

export interface GltfModelOptions {
  url: string | Resource
  position: Cartesian3
  headingPitchRoll?: HeadingPitchRoll
  scale?: number
  minimumPixelSize?: number
  signal?: AbortSignal
}

export async function addGltfModel(scene: Scene, options: GltfModelOptions) {
  const {
    url,
    position,
    headingPitchRoll = new HeadingPitchRoll(),
    scale = 1,
    minimumPixelSize = 0,
    signal,
  } = options
  signal?.throwIfAborted()
  if (scene.isDestroyed()) throw new DOMException('The scene was destroyed.', 'AbortError')
  const model = await Model.fromGltfAsync({
    url,
    modelMatrix: Transforms.headingPitchRollToFixedFrame(position, headingPitchRoll),
    scale,
    minimumPixelSize,
  })
  if (signal?.aborted || scene.isDestroyed()) {
    model.destroy()
    signal?.throwIfAborted()
    throw new DOMException('The scene was destroyed.', 'AbortError')
  }
  const handle = attachPrimitive(scene, model)
  return {
    ...handle,
    setTransform(matrix: Matrix4, size = model.scale) {
      if (model.isDestroyed() || scene.isDestroyed()) return
      model.modelMatrix = matrix
      model.scale = size
      scene.requestRender()
    },
  }
}

import type { Scene } from 'cesium'

export function createTerrainExaggeration(scene: Scene, factor: number, relativeHeight = 0) {
  const original = [scene.verticalExaggeration, scene.verticalExaggerationRelativeHeight] as const
  let applied = factor
  let destroyed = false

  function update(value: number) {
    if (!Number.isFinite(value) || value <= 0) throw new RangeError('高程倍率必须大于零。')
    if (destroyed || scene.isDestroyed()) return
    applied = value
    scene.verticalExaggeration = value
    scene.verticalExaggerationRelativeHeight = relativeHeight
    scene.requestRender()
  }

  update(factor)
  return {
    update,
    destroy() {
      if (destroyed) return
      destroyed = true
      if (
        scene.isDestroyed() ||
        scene.verticalExaggeration !== applied ||
        scene.verticalExaggerationRelativeHeight !== relativeHeight
      )
        return
      scene.verticalExaggeration = original[0]
      scene.verticalExaggerationRelativeHeight = original[1]
      scene.requestRender()
    },
  }
}

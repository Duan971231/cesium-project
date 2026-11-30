import type { Material, Primitive, Scene } from 'cesium'

import { animateScene } from '@/modules/map/animateScene'
import { attachPrimitive } from '@/modules/map/attachPrimitive'

export function attachAnimatedMaterial(
  scene: Scene,
  primitive: Primitive,
  material: Material,
  speed: number,
) {
  const handle = attachPrimitive(scene, primitive)
  let time = 0
  let rate = speed
  let visible = true
  let destroyed = false
  const animate = animateScene(scene, (delta) => {
    time += delta * rate
    material.uniforms['time'] = time
  })
  animate(rate !== 0)
  return {
    primitive,
    setSpeed(value: number) {
      if (destroyed || !Number.isFinite(value)) return
      rate = value
      animate(visible && rate !== 0)
    },
    setVisible(value: boolean) {
      if (destroyed) return
      visible = value
      handle.setVisible(value)
      animate(visible && rate !== 0)
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      animate(false)
      handle.destroy()
      if (!material.isDestroyed()) material.destroy()
    },
  }
}

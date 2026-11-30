import {
  Cartesian3,
  Color,
  Matrix4,
  PointPrimitiveCollection,
  type Scene,
  Transforms,
} from 'cesium'

import { animateScene } from '@/modules/map/animateScene'
import { attachPrimitive } from '@/modules/map/attachPrimitive'

export function createFireParticles(scene: Scene, center: Cartesian3, size = 12, count = 90) {
  if (
    !Number.isFinite(size) ||
    size <= 0 ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 2_000
  ) {
    throw new RangeError('请使用有效的火焰尺寸和粒子数量。')
  }
  const frame = Transforms.eastNorthUpToFixedFrame(center)
  const collection = new PointPrimitiveCollection({ modelMatrix: frame })
  const handle = attachPrimitive(scene, collection)
  const state = Array.from({ length: count }, () => ({
    point: collection.add(),
    phase: Math.random(),
    angle: Math.random() * Math.PI * 2,
    spread: Math.sqrt(Math.random()),
  }))
  const hot = Color.fromCssColorString('#ffdc7a')
  const cool = Color.fromCssColorString('#dd4a22')
  const offset = new Cartesian3()
  const hue = new Color()
  const animate = animateScene(scene, (dt) => {
    for (const particle of state) {
      const phase = (particle.phase + dt * (0.4 + particle.spread * 0.3)) % 1
      particle.phase = phase
      const spread = particle.spread * (0.28 + phase * 0.14) * (1 - phase * 0.8) * size
      offset.x = Math.cos(particle.angle + phase * 1.6) * spread + phase * phase * size * 0.22
      offset.y = Math.sin(particle.angle + phase * 1.6) * spread
      offset.z = phase * size
      particle.point.position = offset
      particle.point.pixelSize = 5 + (1 - phase) * 7
      Color.lerp(hot, cool, phase, hue)
      hue.alpha = (1 - phase) * 0.65
      particle.point.color = hue
    }
  })
  animate(true)
  return {
    setPosition(position: Cartesian3) {
      if (collection.isDestroyed() || scene.isDestroyed()) return
      collection.modelMatrix = Transforms.eastNorthUpToFixedFrame(
        position,
        undefined,
        new Matrix4(),
      )
      scene.requestRender()
    },
    destroy() {
      animate(false)
      handle.destroy()
    },
  }
}

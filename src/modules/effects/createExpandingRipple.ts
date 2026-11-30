import {
  CallbackProperty,
  type Cartesian3,
  Color,
  ColorMaterialProperty,
  type Viewer,
} from 'cesium'

import { animateScene } from '@/modules/map/animateScene'

interface RippleOptions {
  center: Cartesian3
  radius: number
  duration?: number
  height?: number
  color?: Color
}

export function createExpandingRipple(
  viewer: Viewer,
  { center, radius, duration = 2, height = 0, color = Color.AQUAMARINE }: RippleOptions,
) {
  if (!(radius > 0) || !(duration > 0)) throw new RangeError('半径与周期必须大于零。')
  const { scene } = viewer
  let elapsed = 0
  const rings = [0, 0.5].map((offset) => {
    const phase = () => (elapsed / duration + offset) % 1
    const size = new CallbackProperty(() => Math.max(0.5, radius * phase()), false)
    const hue = new Color()
    return viewer.entities.add({
      position: center,
      ellipse: {
        height,
        semiMajorAxis: size,
        semiMinorAxis: size,
        material: new ColorMaterialProperty(
          new CallbackProperty(
            () => color.withAlpha(color.alpha * (1 - phase()) * 0.25, hue),
            false,
          ),
        ),
        outline: true,
        outlineColor: new CallbackProperty(
          () => color.withAlpha(color.alpha * (1 - phase())),
          false,
        ),
      },
    })
  })
  const animate = animateScene(scene, (delta) => (elapsed = (elapsed + delta) % duration))
  animate(true)
  return {
    destroy() {
      animate(false)
      if (viewer.isDestroyed()) return
      for (const ring of rings) viewer.entities.remove(ring)
      scene.requestRender()
    },
  }
}

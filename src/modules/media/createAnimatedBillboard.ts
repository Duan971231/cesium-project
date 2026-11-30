import { BillboardCollection, type Cartesian3, type Scene, VerticalOrigin } from 'cesium'

import { animateScene } from '@/modules/map/animateScene'
import { attachPrimitive } from '@/modules/map/attachPrimitive'

export interface BillboardFrame {
  image: HTMLCanvasElement | HTMLImageElement | string
  duration: number
}

export function createAnimatedBillboard(
  scene: Scene,
  position: Cartesian3,
  frames: readonly BillboardFrame[],
  size = 48,
) {
  if (
    !frames.length ||
    frames.some(({ duration }) => !Number.isFinite(duration) || duration <= 0) ||
    !Number.isFinite(size) ||
    size <= 0
  ) {
    throw new RangeError('动态图标需要有效图帧、时长和尺寸。')
  }
  const billboards = new BillboardCollection({ scene })
  const billboard = billboards.add({
    position,
    width: size,
    height: size,
    verticalOrigin: VerticalOrigin.BOTTOM,
  })
  const handle = attachPrimitive(scene, billboards)
  let period = 0
  const ends = frames.map(({ duration }) => (period += duration))
  let visibleIndex = 0
  let elapsed = 0
  billboard.setImage('0', frames[0]!.image)
  const animate = animateScene(scene, (delta) => {
    elapsed = (elapsed + delta) % period
    const index = ends.findIndex((end) => elapsed < end)
    if (index < 0 || index === visibleIndex) return
    visibleIndex = index
    billboard.setImage(String(index), frames[index]!.image)
  })
  animate(frames.length > 1)
  return {
    billboard,
    destroy() {
      animate(false)
      handle.destroy()
    },
  }
}

import { type Cartesian3, ImageMaterialProperty, PolygonHierarchy, type Viewer } from 'cesium'

import { animateScene } from '@/modules/map/animateScene'

export function createVideoTexture(
  viewer: Viewer,
  video: HTMLVideoElement,
  positions: Cartesian3[],
  height = 0,
) {
  if (positions.length < 3) throw new RangeError('视频贴图需要至少三个坐标。')
  const { scene } = viewer
  const entity = viewer.entities.add({
    polygon: {
      hierarchy: new PolygonHierarchy(positions),
      height,
      material: new ImageMaterialProperty({ image: video }),
    },
  })

  const animate = animateScene(scene, () => {})
  let destroyed = false
  let frameId: number | undefined
  function onFrame() {
    frameId = undefined
    if (destroyed || scene.isDestroyed()) return
    scene.requestRender()
    if (!video.paused && !video.ended) frameId = video.requestVideoFrameCallback(onFrame)
  }

  function update() {
    if (destroyed || scene.isDestroyed()) return
    const playing = !video.paused && !video.ended
    if (typeof video.requestVideoFrameCallback === 'function') {
      if (playing && frameId === undefined) frameId = video.requestVideoFrameCallback(onFrame)
    } else animate(playing)
    scene.requestRender()
  }
  const events = ['play', 'pause', 'loadeddata', 'seeked', 'ended'] as const
  for (const event of events) video.addEventListener(event, update)
  update()
  return {
    entity,
    destroy() {
      if (destroyed) return
      destroyed = true
      for (const event of events) video.removeEventListener(event, update)
      if (frameId !== undefined) video.cancelVideoFrameCallback(frameId)
      animate(false)
      if (viewer.isDestroyed()) return
      viewer.entities.remove(entity)
      scene.requestRender()
    },
  }
}

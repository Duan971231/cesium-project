import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 5-1-4 背景图 · component/Five/Cesium5_1_4background.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()
    const { scene, canvas } = viewer
    const old = scene.backgroundColor,
      sky = scene.skyBox,
      show = sky?.show,
      image = canvas.style.backgroundImage,
      size = canvas.style.backgroundSize
    scope.own(() => {
      scene.backgroundColor = old
      if (sky && show !== undefined) sky.show = show
      canvas.style.backgroundImage = image
      canvas.style.backgroundSize = size
    })
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(110, 30, 22000000) })

    viewer.scene.globe.depthTestAgainstTerrain = true

    viewer.scene.canvas.style.backgroundImage =
      "url('" + import.meta.env.BASE_URL + "demos/images/backGroundImg.jpg')" //设置背景图片
    viewer.canvas.style.backgroundSize = 'cover' // 或 '100% 100%
    //   viewer.canvas.style.backgroundPosition = 'center';
    //   viewer.canvas.style.backgroundRepeat = 'no-repeat';
    //   viewer.canvas.style.backgroundAttachment = 'fixed';
    if (viewer.scene.skyBox) {
      viewer.scene.skyBox.show = false //不显示天空盒
    }
    viewer.scene.backgroundColor = new Cesium.Color(0.0, 0.0, 0.0, 0.0) //设置背景色透明

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

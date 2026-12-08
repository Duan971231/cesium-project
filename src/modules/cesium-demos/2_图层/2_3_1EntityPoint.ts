import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-3-1 entity 点 · 原文件 component/Two/Cesium2_3_1EntityPoint.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    scope.addEntity({
      name: '不贴地',
      position: Cesium.Cartesian3.fromDegrees(119.1679, 25.82, 0),
      point: {
        show: true, // 可选
        pixelSize: 2, // 可选，大小
        color: Cesium.Color.RED, // 可选，颜色
        outlineWidth: 2, // 可选，变宽宽度
        outlineColor: Cesium.Color.WHITE, // 可选，边框颜色
        scaleByDistance: new Cesium.NearFarScalar(0, 1, 1000000, 50), // 根据距离缩放，可选
        translucencyByDistance: new Cesium.NearFarScalar(0, 1, 10000000, 0), // 根据距离设置透明度，可选
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 1000000), // 可选，距离相机多远范围内可见
      },
    })
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(119.1679, 25.82, 90000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

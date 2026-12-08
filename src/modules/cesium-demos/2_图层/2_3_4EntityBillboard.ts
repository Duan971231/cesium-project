import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-3-4 图标 · 原文件 component/Two/Cesium2_3_4EntityBillboard.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    //   // 由示例目录检查三维模式。
    scope.addEntity({
      position: Cesium.Cartesian3.fromDegrees(119, 37),
      id: 'test1',
      billboard: {
        show: true,
        image: import.meta.env.BASE_URL + 'demos/dhs.jpeg',
        //   pixelOffset: new Cesium.Cartesian2(10, 20), //用于指定像素偏移
        //   eyeOffset: Cesium.Cartesian3.fromDegrees(0, 0, 0), // 相对于眼睛的偏移
        horizontalOrigin: Cesium.HorizontalOrigin.CENTER, // 纵向，起始位置，left, center, right
        verticalOrigin: Cesium.VerticalOrigin.CENTER, // 横坐标中心点起始位置, top, center, bottom
        /**
         * {@link Cesium.HeightReference.NONE} 绝对高度, 使用坐标中明确的高度值, 忽略地形起伏
         * {@link Cesium.HeightReference.CLAMP_TO_GROUND} 紧贴地形表面, 完全贴附在地形表面，忽略坐标中的高度值，随地形起伏而变化
         * {@link Cesium.HeightReference.RELATIVE_TO_GROUND} 在地形表面上方的指定高度 相对于地形表面的高度, 坐标中的高度值表示离地高度, 随地形起伏保持固定离地高度
         */
        heightReference: Cesium.HeightReference.NONE,
        color: Cesium.Color.RED,
        width: 200,
        height: 200,
        scaleByDistance: new Cesium.NearFarScalar(0, 1, 1000000, 1), // 根据距离缩放，可选
        translucencyByDistance: new Cesium.NearFarScalar(0, 1, 10000000, 0), // 根据距离设置透明度，可选
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 1000000), // 可选，距离相机多远范围内可见
        pixelOffsetScaleByDistance: new Cesium.NearFarScalar(0, 100, 10000000, 0), // 根据距相机的距离设置pixelOffset。
        //   disableDepthTestDistance: 1, // 指定要禁用深度测试的距相机的距离。
        //   imageSubRegion: new Cesium.BoundingRectangle(0, 0, 500, 500), // entity中的感觉没用。primitive中可以用
        rotation: (90 * Math.PI) / 180,
        //   alignedAxis: Cesium.Cartesian3.fromDegrees(0, 0, 180),// 用于指定单位矢量旋转轴。
      },
      point: {
        color: Cesium.Color.RED,
        pixelSize: 20,
      },
    })
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(119, 37, 250000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

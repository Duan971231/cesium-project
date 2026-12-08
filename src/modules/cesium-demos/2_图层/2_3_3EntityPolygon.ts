import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-3-3 entity 面 · 原文件 component/Two/Cesium2_3_3EntityPolygon.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    // 由示例目录检查三维模式。
    scope.addEntity({
      name: '最简单的贴地面',
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArray([
          119.0, 37.0, 119.0, 32.0, 107.0, 33.0, 102.0, 31.0, 102.0, 35.0,
        ]),
        material: Cesium.Color.RED.withAlpha(0.5), // 材质案例同 Cesium2_3_2EntityPolyline.vue 内
        // height: 100000, // 图像高度
        /**
         * {@link Cesium.HeightReference.NONE} 绝对高度, 使用坐标中明确的高度值, 忽略地形起伏
         * {@link HeightReference.CLAMP_TO_GROUND} 紧贴地形表面, 完全贴附在地形表面，忽略坐标中的高度值，随地形起伏而变化
         * {@link HeightReference.RELATIVE_TO_GROUND} 在地形表面上方的指定高度 相对于地形表面的高度, 坐标中的高度值表示离地高度, 随地形起伏保持固定离地高度
         */
        heightReference: Cesium.HeightReference.NONE,
        perPositionHeight: true, // 多边形的每个点，是否使用不同的高度值
        extrudedHeight: 100000, // 多边形的突出面相对于椭球面的高度
        extrudedHeightReference: Cesium.HeightReference.NONE, // 同heightReference
        // fill: false, // 是否用提供的材质填充多边形，默认：true。
        outline: true,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 1,
        closeTop: true,
        closeBottom: true,
        /**
         * 指定折线是投射还是接收来自每个光源的阴影。
         * {@link Cesium.ShadowMode.DISABLED}: 默认值，完全禁用阴影
         * {@link Cesium.ShadowMode.ENABLED}: 完全启用阴影，投射阴影到其他物体上，接收其他物体的阴影
         * {@link Cesium.ShadowMode.CAST_ONLY}: 投射阴影到其他物体上，但是不接收其他物体的阴影，适用于空中物体
         * {@link Cesium.ShadowMode.RECEIVE_ONLY}: 不投射阴影，接收其他物体的阴影，适用于地面物体
         */
        // shadows: Cesium.ShadowMode.DISABLED,
        /**
         * {@link Cesium.ArcType.GEODESIC}:测地线，两点间的最短路径，远距离2D上会有弧度
         * {@link Cesium.ArcType.RHUMB}: 恒向线/等角航线， 保持恒定方位的路径, 与所有经线相交的角度相同
         * {@link Cesium.ArcType.NONE}: 直线，不能跟clampToGround一起用, 会渲染报错
         */
        // arcType: Cesium.ArcType.RHUMB,
        // distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 10000000), // 可选，距离相机多远范围内可见
        /**
         * 用于指定该折线在地面上时是否对地形，3D瓷砖或两者进行分类。
         * {@link  Cesium.ClassificationType.BOTH} 贴附在地形表面， 贴附在3D模型表面，不作为独立几何体
         * {@link  Cesium.ClassificationType.TERRAIN} 贴附在地形表面， 不贴附在3D模型表面，不作为独立几何体，（例如： 地形上的道路），可搭配`clampToGround: true`, 确保线条贴地形，高度为0。
         * {@link  Cesium.ClassificationType.CESIUM_3D_TILE} 不贴附在地形表面， 贴附在3D模型表面，不作为独立几何体（例如：建筑物上的管线）
         */
        //   classificationType: Cesium.ClassificationType.CESIUM_3D_TILE,
        /**
         * 指定用于排序地面几何图形的zIndex。仅当`clampToGround`为true并且支持地形上的折线时才有效。
         * 数值越大，越在上面
         */
        //   zIndex: 2,
      },
    })
    scope.addEntity({
      name: '贴地围墙',
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArray([
          115.0, 37.0, 115.0, 32.0, 103.0, 33.0, 98.0, 31.0, 98.0, 35.0,
        ]),
        material: Cesium.Color.GREEN.withAlpha(0.5),
        extrudedHeight: 50000.0,
        closeTop: false,
        closeBottom: false,
      },
    })
    scope.addEntity({
      name: '立面拉伸填充面',
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArrayHeights([
          108.0, 25.0, 100000, 100.0, 25.0, 100000, 100.0, 30.0, 100000, 108.0, 30.0, 300000,
        ]),
        extrudedHeight: 0,
        perPositionHeight: true,
        material: Cesium.Color.ORANGE.withAlpha(0.5),
        outline: true,
        outlineColor: Cesium.Color.BLACK,
      },
    })
    scope.addEntity({
      name: '立体悬浮面',
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArrayHeights([
          93.0, 41.0, 0.0, 88.0, 41.0, 5000.0, 83.0, 36.0, 95550.0,
        ]),
        perPositionHeight: true,
        material: Cesium.Color.CYAN.withAlpha(0.5),
        outline: true,
        outlineColor: Cesium.Color.BLACK,
      },
    })
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(108, 35, 3400000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

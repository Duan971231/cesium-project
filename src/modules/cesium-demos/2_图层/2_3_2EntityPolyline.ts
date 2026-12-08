import * as Cesium from 'cesium'

import { demoScope, preserveClock } from '../common/demoScope'

/** 2-3-2 entity 线 · 原文件 component/Two/Cesium2_3_2EntityPolyline.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    scope.own(preserveClock(viewer))

    scope.addEntity({
      id: 'polyline', // 可选，
      name: '线',
      polyline: {
        show: true, // 可选，默认true
        width: 6, // 可选，默认1
        positions: [
          Cesium.Cartesian3.fromDegrees(70, 70, 0),
          Cesium.Cartesian3.fromDegrees(120, 40, 0),
          Cesium.Cartesian3.fromDegrees(120, 20, 0),
        ],
        material: new Cesium.PolylineOutlineMaterialProperty({
          color: Cesium.Color.RED,
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 4,
        }),
        //   depthFailMaterial: Cesium.Color.BLACK, // 用于指定折线低于地形时用于绘制折线的材料。
        //   clampToGround: true, // 让线条贴地，即使有高程数据, 可选，默认false
        /**
         * {@link Cesium.ArcType.GEODESIC}:测地线，两点间的最短路径，远距离2D上会有弧度
         * {@link Cesium.ArcType.RHUMB}: 恒向线/等角航线， 保持恒定方位的路径, 与所有经线相交的角度相同
         * {@link Cesium.ArcType.NONE}: 直线，不能跟clampToGround一起用, 会渲染报错
         */
        arcType: Cesium.ArcType.RHUMB,
        /**
         * 可选
         * {@link granularity} 如果arcType不是ArcType.NONE，则意义是：指定每个纬度和经度之间的角度距离。
         * 值越小，精细度越高，性能越低
         * 默认值：{@link Cesium.Math.RADIANS_PER_DEGREE} // // 约0.01745弧度
         * 当Cesium.ArcType.NONE，设置无效
         */
        //   granularity: Cesium.Math.RADIANS_PER_DEGREE,
        /**
         * 指定折线是投射还是接收来自每个光源的阴影。
         * {@link Cesium.ShadowNode.DISABLED}: 默认值，完全禁用阴影
         * {@link Cesium.ShadowNode.ENABLED}: 完全启用阴影，投射阴影到其他物体上，接收其他物体的阴影
         * {@link Cesium.ShadowNode.CAST_ONLY}: 投射阴影到其他物体上，但是不接收其他物体的阴影，适用于空中物体
         * {@link Cesium.ShadowNode.RECEIVE_ONLY}: 不投射阴影，接收其他物体的阴影，适用于地面物体
         */
        shadows: Cesium.ShadowMode.DISABLED,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 10000000), // 可选，距离相机多远范围内可见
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
    /** 多种材质的线条 */
    scope.addEntity({
      id: 'polyline1', // 可选，
      name: '线',
      polyline: {
        show: true, // 可选，默认true
        width: 6, // 可选，默认1
        positions: [
          Cesium.Cartesian3.fromDegrees(119.5, 40, 0),
          Cesium.Cartesian3.fromDegrees(119.5, 20, 0),
        ],
        //   material: Cesium.Color.RED,
        material: new Cesium.ColorMaterialProperty(Cesium.Color.RED),
        arcType: Cesium.ArcType.NONE,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 10000000), // 可选，距离相机多远范围内可见
      },
    })

    const compositeMaterial = new Cesium.CompositeMaterialProperty()

    // 添加不同时间段的材质
    compositeMaterial.intervals.addInterval(
      new Cesium.TimeInterval({
        start: Cesium.JulianDate.fromIso8601('2024-01-01T00:00:00Z'),
        stop: Cesium.JulianDate.fromIso8601('2024-01-01T06:00:00Z'),
        data: new Cesium.ColorMaterialProperty(Cesium.Color.RED),
      }),
    )

    compositeMaterial.intervals.addInterval(
      new Cesium.TimeInterval({
        start: Cesium.JulianDate.fromIso8601('2024-01-01T06:00:00Z'),
        stop: Cesium.JulianDate.fromIso8601('2024-01-01T12:00:00Z'),
        data: new Cesium.ColorMaterialProperty(Cesium.Color.GREEN),
      }),
    )
    scope.addEntity({
      id: 'polyline2', // 可选，
      name: '线',
      polyline: {
        show: true, // 可选，默认true
        width: 6, // 可选，默认1
        positions: [
          Cesium.Cartesian3.fromDegrees(119, 40, 0),
          Cesium.Cartesian3.fromDegrees(119, 20, 0),
        ],
        material: compositeMaterial,
        arcType: Cesium.ArcType.NONE,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 10000000), // 可选，距离相机多远范围内可见
      },
    })
    viewer.clock.currentTime = Cesium.JulianDate.fromIso8601('2024-01-01T05:59:50Z')
    // 设置一个24小时的时间段
    const start = Cesium.JulianDate.fromIso8601('2024-01-01T05:59:55Z')
    const end = Cesium.JulianDate.fromIso8601('2024-01-02T06:00:55Z')

    viewer.clock.startTime = start
    viewer.clock.stopTime = end
    viewer.clock.currentTime = start
    viewer.clock.multiplier = 1 // 1秒现实时间 = 1小时模拟时间
    viewer.clock.clockRange = Cesium.ClockRange.CLAMPED // 循环播放
    viewer.clock.shouldAnimate = true // 开始动画

    // GridMaterialProperty
    scope.addEntity({
      id: 'polyline3', // 可选，
      name: '线',
      polyline: {
        show: true, // 可选，默认true
        width: 60, // 可选，默认1
        positions: [
          Cesium.Cartesian3.fromDegrees(118.5, 40, 0),
          Cesium.Cartesian3.fromDegrees(118.5, 20, 0),
        ],
        material: new Cesium.GridMaterialProperty({
          color: Cesium.Color.RED,
          cellAlpha: 0.5,
          lineCount: new Cesium.Cartesian2(20, 5), // 定义网格线的横竖数量
          lineThickness: new Cesium.Cartesian2(2, 2), // 定义网格线粗细
          lineOffset: new Cesium.Cartesian2(0.5, 0.5), // 偏移，让网格不在边界上
        }),
        arcType: Cesium.ArcType.NONE,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 10000000), // 可选，距离相机多远范围内可见
      },
    })
    //ImageMaterialProperty
    scope.addEntity({
      id: 'polyline4', // 可选，
      name: '线',
      polyline: {
        show: true, // 可选，默认true
        width: 60, // 可选，默认1
        positions: [
          Cesium.Cartesian3.fromDegrees(118, 40, 0),
          Cesium.Cartesian3.fromDegrees(118, 20, 0),
        ],
        material: new Cesium.ImageMaterialProperty({
          image: import.meta.env.BASE_URL + 'demos/dhs.jpeg',
          repeat: new Cesium.Cartesian2(100, 1),
          color: Cesium.Color.RED,
          transparent: true,
        }),
        arcType: Cesium.ArcType.NONE,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 10000000), // 可选，距离相机多远范围内可见
      },
    })
    // PolylineGlowMaterialProperty  创建发光折现
    scope.addEntity({
      id: 'polyline5', // 可选，
      name: '线',
      polyline: {
        show: true, // 可选，默认true
        width: 60, // 可选，默认1
        positions: [
          Cesium.Cartesian3.fromDegrees(117.5, 40, 0),
          Cesium.Cartesian3.fromDegrees(117.5, 20, 0),
        ],
        material: new Cesium.PolylineGlowMaterialProperty({
          color: Cesium.Color.CYAN, // 发光颜色
          glowPower: 1, // 发光强度
          taperPower: 0.1, // 锥形衰减功率
        }),
        arcType: Cesium.ArcType.NONE,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 10000000), // 可选，距离相机多远范围内可见
      },
    })
    // StripeMaterialProperty 条纹材质
    scope.addEntity({
      id: 'polyline6', // 可选，
      name: '线',
      polyline: {
        show: true, // 可选，默认true
        width: 6, // 可选，默认1
        positions: [
          Cesium.Cartesian3.fromDegrees(117, 40, 0),
          Cesium.Cartesian3.fromDegrees(117, 20, 0),
        ],
        material: new Cesium.StripeMaterialProperty({
          evenColor: Cesium.Color.WHITE, // 偶数条纹颜色
          oddColor: Cesium.Color.BLACK, // 奇数条纹颜色
          repeat: 150, // 重复次数
          orientation: Cesium.StripeOrientation.VERTICAL, // 条纹方向
        }),
        arcType: Cesium.ArcType.NONE,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 10000000), // 可选，距离相机多远范围内可见
      },
    })
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(100, 38, 8500000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-3-5 其他Entity · 原文件 component/Two/Cesium2_3_5OtherEntity.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    // box
    scope.addEntity({
      position: Cesium.Cartesian3.fromDegrees(119, 37),
      box: {
        dimensions: new Cesium.Cartesian3(11000, 11000, 110000), // 用于指定长宽高
        /**
         * {@link Cesium.HeightReference.NONE} 绝对高度, 使用坐标中明确的高度值, 忽略地形起伏
         * {@link Cesium.HeightReference.CLAMP_TO_GROUND} 紧贴地形表面, 完全贴附在地形表面，忽略坐标中的高度值，随地形起伏而变化
         * {@link Cesium.HeightReference.RELATIVE_TO_GROUND} 在地形表面上方的指定高度 相对于地形表面的高度, 坐标中的高度值表示离地高度, 随地形起伏保持固定离地高度
         */
        heightReference: Cesium.HeightReference.NONE,
        fill: true,
        material: Cesium.Color.RED, // 具体可看Cesium2_3_1EntityPoint.vue
        outline: true,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 10,
        /**
         * 指定折线是投射还是接收来自每个光源的阴影。
         * {@link Cesium.ShadowMode.DISABLED}: 默认值，完全禁用阴影
         * {@link Cesium.ShadowMode.ENABLED}: 完全启用阴影，投射阴影到其他物体上，接收其他物体的阴影
         * {@link Cesium.ShadowMode.CAST_ONLY}: 投射阴影到其他物体上，但是不接收其他物体的阴影，适用于空中物体
         * {@link Cesium.ShadowMode.RECEIVE_ONLY}: 不投射阴影，接收其他物体的阴影，适用于地面物体
         */
        shadows: Cesium.ShadowMode.DISABLED,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 1000000), // 可选，距离相机多远范围内可见
      },
    })
    // corridor
    scope.addEntity({
      corridor: {
        positions: Cesium.Cartesian3.fromDegreesArray([119, 37.5, 116, 30, 115, 31]),
        width: 10000,
        material: Cesium.Color.RED,
        height: 0,
        /**
         * {@link Cesium.HeightReference.NONE} 绝对高度, 使用坐标中明确的高度值, 忽略地形起伏
         * {@link Cesium.HeightReference.CLAMP_TO_GROUND} 紧贴地形表面, 完全贴附在地形表面，忽略坐标中的高度值，随地形起伏而变化
         * {@link Cesium.HeightReference.RELATIVE_TO_GROUND} 在地形表面上方的指定高度 相对于地形表面的高度, 坐标中的高度值表示离地高度, 随地形起伏保持固定离地高度
         */
        heightReference: Cesium.HeightReference.NONE,
        outline: true,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 100,
        extrudedHeight: 100000, // 多边形的突出面相对于椭球面的高度
        extrudedHeightReference: Cesium.HeightReference.NONE, // 同heightReference
        /**
         * {@link Cesium.CornerType.ROUNDED} 默认值：圆润转角
         * {@link Cesium.CornerType.MITERED} 尖头转角
         * {@link Cesium.CornerType.BEVELED} 平头转角
         */
        // cornerType: Cesium.CornerType.ROUNDED,
        /**
         * 可选
         * {@link granularity} 如果arcType不是ArcType.NONE，则意义是：指定每个纬度和经度之间的角度距离。
         * 值越小，精细度越高，性能越低
         * 默认值：{@link Cesium.Math.RADIANS_PER_DEGREE} // // 约0.01745弧度
         * 当Cesium.ArcType.NONE，设置无效
         */
        //   granularity: Cesium.Math.RADIANS_PER_DEGREE,
        fill: true,
        /**
         * 指定折线是投射还是接收来自每个光源的阴影。
         * {@link Cesium.ShadowMode.DISABLED}: 默认值，完全禁用阴影
         * {@link Cesium.ShadowMode.ENABLED}: 完全启用阴影，投射阴影到其他物体上，接收其他物体的阴影
         * {@link Cesium.ShadowMode.CAST_ONLY}: 投射阴影到其他物体上，但是不接收其他物体的阴影，适用于空中物体
         * {@link Cesium.ShadowMode.RECEIVE_ONLY}: 不投射阴影，接收其他物体的阴影，适用于地面物体
         */
        shadows: Cesium.ShadowMode.DISABLED,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 1000000), // 可选，距离相机多远范围内可见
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
    // Cylinder圆柱体
    scope.addEntity({
      position: Cesium.Cartesian3.fromDegrees(117, 36),
      cylinder: {
        show: true,
        length: 10000,
        topRadius: 100000,
        bottomRadius: 100000,
        /**
         * {@link Cesium.HeightReference.NONE} 绝对高度, 使用坐标中明确的高度值, 忽略地形起伏
         * {@link Cesium.HeightReference.CLAMP_TO_GROUND} 紧贴地形表面, 完全贴附在地形表面，忽略坐标中的高度值，随地形起伏而变化
         * {@link Cesium.HeightReference.RELATIVE_TO_GROUND} 在地形表面上方的指定高度 相对于地形表面的高度, 坐标中的高度值表示离地高度, 随地形起伏保持固定离地高度
         */
        heightReference: Cesium.HeightReference.NONE,
        fill: true,
        material: Cesium.Color.SKYBLUE,
        outline: true,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 100,
        numberOfVerticalLines: 32, //默认：16. 沿着轮廓的周长绘制的垂直线的数量。
        slices: 256, // 默认128
        /**
         * 指定折线是投射还是接收来自每个光源的阴影。
         * {@link Cesium.ShadowMode.DISABLED}: 默认值，完全禁用阴影
         * {@link Cesium.ShadowMode.ENABLED}: 完全启用阴影，投射阴影到其他物体上，接收其他物体的阴影
         * {@link Cesium.ShadowMode.CAST_ONLY}: 投射阴影到其他物体上，但是不接收其他物体的阴影，适用于空中物体
         * {@link Cesium.ShadowMode.RECEIVE_ONLY}: 不投射阴影，接收其他物体的阴影，适用于地面物体
         */
        shadows: Cesium.ShadowMode.DISABLED,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 1000000), // 可选，距离相机多远范围内可见
      },
    })
    // Ellipse椭圆
    scope.addEntity({
      position: Cesium.Cartesian3.fromDegrees(118.5, 34),
      ellipse: {
        show: true,
        semiMajorAxis: 100000, // 长轴长度
        semiMinorAxis: 50000, // 短轴长度
        height: 10000,
        /**
         * {@link Cesium.HeightReference.NONE} 绝对高度, 使用坐标中明确的高度值, 忽略地形起伏
         * {@link Cesium.HeightReference.CLAMP_TO_GROUND} 紧贴地形表面, 完全贴附在地形表面，忽略坐标中的高度值，随地形起伏而变化
         * {@link Cesium.HeightReference.RELATIVE_TO_GROUND} 在地形表面上方的指定高度 相对于地形表面的高度, 坐标中的高度值表示离地高度, 随地形起伏保持固定离地高度
         */
        heightReference: Cesium.HeightReference.NONE,
        extrudedHeight: 100000, // 多边形的突出面相对于椭球面的高度
        extrudedHeightReference: Cesium.HeightReference.NONE, // 同heightReference
        rotation: Math.PI / 2, // ，指定椭圆从北方逆时针旋转。
        stRotation: Math.PI / 2, //纹理从北方逆时针旋转。
        /**
         * 可选
         * {@link granularity} 如果arcType不是ArcType.NONE，则意义是：指定每个纬度和经度之间的角度距离。
         * 值越小，精细度越高，性能越低
         * 默认值：{@link Cesium.Math.RADIANS_PER_DEGREE} // // 约0.01745弧度
         * 当Cesium.ArcType.NONE，设置无效
         */
        //   granularity: Cesium.Math.RADIANS_PER_DEGREE,
        fill: false,
        material: Cesium.Color.CYAN, // 同Cesium2_3_2EntityPolyline.vue
        outline: true,
        outlineColor: Cesium.Color.RED,
        numberOfVerticalLines: 32, // 默认：16 沿着轮廓的周长绘制的垂直线的数量。
        /**
         * 指定折线是投射还是接收来自每个光源的阴影。
         * {@link Cesium.ShadowMode.DISABLED}: 默认值，完全禁用阴影
         * {@link Cesium.ShadowMode.ENABLED}: 完全启用阴影，投射阴影到其他物体上，接收其他物体的阴影
         * {@link Cesium.ShadowMode.CAST_ONLY}: 投射阴影到其他物体上，但是不接收其他物体的阴影，适用于空中物体
         * {@link Cesium.ShadowMode.RECEIVE_ONLY}: 不投射阴影，接收其他物体的阴影，适用于地面物体
         */
        shadows: Cesium.ShadowMode.DISABLED,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 1000000), // 可选，距离相机多远范围内可见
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
    // 椭球 Ellipsoid
    scope.addEntity({
      position: Cesium.Cartesian3.fromDegrees(118.5, 33),
      ellipsoid: {
        radii: Cesium.Cartesian3.fromDegrees(1, 1, 0), //
        innerRadii: Cesium.Cartesian3.fromDegrees(0.1, 1, 0), //
        outline: true,
        minimumClock: Math.PI / 2, // 默认0
        maximumClock: Math.PI, // 默认 2* PI
        minimumCone: Math.PI / 2, // 默认： 0
        maximumCone: Math.PI, // 默认 PI
        material: Cesium.Color.RED,
      },
    })
    // label
    scope.addEntity({
      position: Cesium.Cartesian3.fromDegrees(118.5, 30),
      label: {
        show: true,
        text: 'label',
        font: '24px sans-serif',
        // style: Cesium.LabelStyle.OUTLINE,
        scale: 1,
        showBackground: true, // 默认false
        backgroundColor: Cesium.Color.BLACK,
        backgroundPadding: new Cesium.Cartesian2(40, 20),
        pixelOffset: new Cesium.Cartesian2(20, 20), // 偏移量
        horizontalOrigin: Cesium.HorizontalOrigin.LEFT, // 横向起始位置
        verticalOrigin: Cesium.VerticalOrigin.TOP, // 竖向 起始位置
        fillColor: Cesium.Color.RED,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 100,
        translucencyByDistance: new Cesium.NearFarScalar(0, 1, 10000000, 0), // 根据距离设置透明度，可选
        scaleByDistance: new Cesium.NearFarScalar(0, 1, 1000000, 1), // 根据距离缩放，可选
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 1000000), // 可选，距离相机多远范围内可见
        // disableDepthTestDistance: Number.POSITIVE_INFINITY, // 禁用深度测试，可以解决label跟polygon颜色影响问题
      },
    })
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(117, 34, 1150000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

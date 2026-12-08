import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-7 EllipseGeometry · 原文件 component/Two/Primitive/Cesium2_4_7EllipseGeometry.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives()

    // EllipseGeometry
    const ellipseGeometry = new Cesium.GeometryInstance({
      geometry: new Cesium.EllipseGeometry({
        center: Cesium.Cartesian3.fromDegrees(119, 27),
        semiMajorAxis: 100000, // 单位米
        semiMinorAxis: 50000, // 单位米
        //   ellipsoid: Cesium.Ellipsoid.WGS84,
        height: 1000, // 单位米
        extrudedHeight: 10000, // 边凸出高度
        rotation: 90, // 逆时针旋转角度
        stRotation: 90, // 纹理的旋转
        vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
        granularity: Cesium.Math.RADIANS_PER_DEGREE, // 粒度
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.5)),
      },
    })

    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [ellipseGeometry],
        appearance: new Cesium.PerInstanceColorAppearance({
          // flat: true, // 是否统一着色
          translucent: true,
          // closed: true,
          renderState: {
            lineWidth: Math.min(4.0, viewer.scene.maximumAliasedLineWidth),
          },
        }),
      }),
    )

    // EllipseOutlineGeometry
    const ellipseOutlineGeometry = new Cesium.GeometryInstance({
      geometry: new Cesium.EllipseOutlineGeometry({
        center: Cesium.Cartesian3.fromDegrees(118, 27),
        semiMajorAxis: 100000, // 单位米
        semiMinorAxis: 50000, // 单位米
        //   ellipsoid: Cesium.Ellipsoid.WGS84,
        height: 1000, // 单位米
        extrudedHeight: 10000, // 边凸出高度
        rotation: 90, // 逆时针旋转角度
        granularity: Cesium.Math.RADIANS_PER_DEGREE, // 粒度
        numberOfVerticalLines: 16, // 在挤出的椭圆的顶面和底面之间绘制的线数
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.5)),
      },
    })

    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [ellipseOutlineGeometry],
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true, // 是否统一着色
          translucent: true,
          // closed: true,
          renderState: {
            lineWidth: Math.min(4.0, viewer.scene.maximumAliasedLineWidth),
          },
        }),
      }),
    )
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(118.5, 27, 320000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

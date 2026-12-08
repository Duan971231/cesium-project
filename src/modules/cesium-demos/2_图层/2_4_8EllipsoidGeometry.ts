import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-8 EllipsoidGeometry · 原文件 component/Two/Primitive/Cesium2_4_8EllipsoidGeometry.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives()

    // EllipsoidGeometry
    const ellipseidGeometry = new Cesium.GeometryInstance({
      geometry: new Cesium.EllipsoidGeometry({
        radii: new Cesium.Cartesian3(2, 1, 2), // 椭圆体在x,y,z方向上的半径
        innerRadii: new Cesium.Cartesian3(2, 1, 2), // 椭圆体在x,y,z方向上的内半径。一般同radii
        minimumClock: 0, // 从x轴到y轴的最小角度
        maximumClock: Math.PI * 2,
        minimumCone: 0, // 从Z到-Z的最小角度
        maximumCone: Math.PI,
        stackPartitions: 64, // 椭球分为堆栈的次数
        slicePartitions: 64, // 椭球分为径向切片的次数
        vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
      }),
      modelMatrix: Cesium.Matrix4.multiplyByUniformScale(
        Cesium.Matrix4.multiplyByTranslation(
          Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(119.0, 27.0)),
          new Cesium.Cartesian3(0.0, 0.0, 1000),
          new Cesium.Matrix4(),
        ),
        9000,
        new Cesium.Matrix4(),
      ),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.5)),
      },
    })

    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [ellipseidGeometry],
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true, // 是否统一着色
          translucent: true,
          // closed: true,
          renderState: {
            lineWidth: Math.min(4.0, viewer.scene.maximumAliasedLineWidth),
          },
        }),
        shadows: Cesium.ShadowMode.DISABLED,
      }),
    )

    // outline EllipsoidOutlineGeometry
    const ellipseIdOutlineGeometry = new Cesium.GeometryInstance({
      geometry: new Cesium.EllipsoidOutlineGeometry({
        radii: new Cesium.Cartesian3(2, 1, 2), // 椭圆体在x,y,z方向上的半径
        innerRadii: new Cesium.Cartesian3(2, 1, 2), // 椭圆体在x,y,z方向上的内半径。一般同radii
        minimumClock: 0, // 从x轴到y轴的最小角度
        maximumClock: Math.PI * 2,
        minimumCone: 0, // 从Z到-Z的最小角度
        maximumCone: Math.PI,
        stackPartitions: 64, // 椭球分为堆栈的次数
        slicePartitions: 64, // 椭球分为径向切片的次数
        subdivisions: 128, // 每条线的点数，确定曲率的粒度
      }),
      modelMatrix: Cesium.Matrix4.multiplyByUniformScale(
        Cesium.Matrix4.multiplyByTranslation(
          Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(118.0, 27.0)),
          new Cesium.Cartesian3(0.0, 0.0, 1000),
          new Cesium.Matrix4(),
        ),
        9000,
        new Cesium.Matrix4(),
      ),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.5)),
      },
    })

    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [ellipseIdOutlineGeometry],
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true, // 是否统一着色
          translucent: true,
          // closed: true,
          renderState: {
            lineWidth: Math.min(4.0, viewer.scene.maximumAliasedLineWidth),
          },
        }),
        shadows: Cesium.ShadowMode.DISABLED,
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

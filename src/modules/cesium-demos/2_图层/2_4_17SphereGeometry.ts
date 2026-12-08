import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-17 SphereGeometry · 原文件 component/Two/Primitive/Cesium2_4_17SphereGeometry.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives()

    //SphereGeometry
    const sphere = new Cesium.GeometryInstance({
      geometry: new Cesium.SphereGeometry({
        radius: 10000,
        stackPartitions: 64, // 椭球划分为堆栈的次数，默认64
        slicePartitions: 64, // 径向切片的次数，默认64
        vertexFormat: Cesium.VertexFormat.POSITION_ONLY,
      }),
      modelMatrix: Cesium.Matrix4.multiplyByTranslation(
        Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(118.0, 27.0)),
        new Cesium.Cartesian3(0.0, 0.0, 10000),
        new Cesium.Matrix4(),
      ),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })

    primitives.add(
      new Cesium.Primitive({
        geometryInstances: sphere,
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true,
          translucent: true,
        }),
      }),
    )

    //
    const sphereOutline = new Cesium.GeometryInstance({
      geometry: new Cesium.SphereOutlineGeometry({
        radius: 10000,
        stackPartitions: 64, // 椭球划分为堆栈的次数，默认64
        slicePartitions: 64, // 径向切片的次数，默认64
        subdivisions: 200, // 每条线的点数
      }),
      modelMatrix: Cesium.Matrix4.multiplyByTranslation(
        Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(117.0, 27.0)),
        new Cesium.Cartesian3(0.0, 0.0, 10000),
        new Cesium.Matrix4(),
      ),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })

    primitives.add(
      new Cesium.Primitive({
        geometryInstances: sphereOutline,
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true,
          translucent: true,
        }),
      }),
    )
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(117.5, 27, 260000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

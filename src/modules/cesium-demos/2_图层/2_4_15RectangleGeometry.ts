import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-15 RectangleGeometry · 原文件 component/Two/Primitive/Cesium2_4_15RectangleGeometry.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives()

    // RectangleGeometry
    const polylineVolume = new Cesium.GeometryInstance({
      geometry: new Cesium.RectangleGeometry({
        rectangle: Cesium.Rectangle.fromDegrees(115.0, 29.0, 119.0, 32.0),
        height: 10000.0,
        vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
        //   granularity: Cesium.Math.DEGREES_PER_RADIAN,
        rotation: Math.PI / 2,
        stRotation: 0, // 材质旋转
        extrudedHeight: 1000,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: polylineVolume,
        appearance: new Cesium.PerInstanceColorAppearance({
          // flat: true,
          translucent: true,
        }),
      }),
    )

    // outline
    const polylineOutlineVolume = new Cesium.GeometryInstance({
      geometry: new Cesium.RectangleOutlineGeometry({
        rectangle: Cesium.Rectangle.fromDegrees(115.0, 20.0, 119.0, 23.0),
        height: 10000.0,
        rotation: Math.PI / 2,
        extrudedHeight: 1000,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: polylineOutlineVolume,
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true,
          translucent: true,
        }),
      }),
    )
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(117, 30, 720000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

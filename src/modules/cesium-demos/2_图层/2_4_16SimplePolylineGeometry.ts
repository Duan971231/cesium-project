import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-16 SimplePolylineGeometry · 原文件 component/Two/Primitive/Cesium2_4_16SimplePolylineGeometry.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives()

    const simplePolyline = new Cesium.GeometryInstance({
      geometry: new Cesium.SimplePolylineGeometry({
        positions: Cesium.Cartesian3.fromDegreesArray([119, 27, 120, 27, 115, 26]),
        colors: [Cesium.Color.RED, Cesium.Color.BLACK, Cesium.Color.WHITE],
        colorsPerVertex: true,
        arcType: Cesium.ArcType.NONE,
        //   granularity: Cesium.Math.DEGREES_PER_RADIAN,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: simplePolyline,
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true,
          translucent: true,
        }),
      }),
    )
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(118, 27, 680000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

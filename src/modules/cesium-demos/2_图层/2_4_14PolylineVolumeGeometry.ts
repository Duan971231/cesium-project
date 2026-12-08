import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-14 PolylineVolumeGeometry · 原文件 component/Two/Primitive/Cesium2_4_14PolylineVolumeGeometry.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives()

    function computeCircle(radius: number) {
      const positions = []
      for (let i = 0; i < 360; i++) {
        const radians = Cesium.Math.toRadians(i)
        positions.push(
          new Cesium.Cartesian2(radius * Math.cos(radians), radius * Math.sin(radians)),
        )
      }
      return positions
    }

    const volume = new Cesium.PolylineVolumeGeometry({
      polylinePositions: Cesium.Cartesian3.fromDegreesArray([119.0, 40.0, 115.0, 37.0]),
      vertexFormat: Cesium.VertexFormat.POSITION_ONLY,
      shapePositions: computeCircle(100000.0),
    })

    // PolylineVolumeGeometry
    const polylineVolume = new Cesium.GeometryInstance({
      geometry: volume,
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: polylineVolume,
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true,
          translucent: true,
        }),
      }),
    )

    // outline
    const polylineOutlieVolume = new Cesium.GeometryInstance({
      geometry: new Cesium.PolylineVolumeOutlineGeometry({
        polylinePositions: Cesium.Cartesian3.fromDegreesArray([119.0, 36.0, 115.0, 33.0]),
        shapePositions: computeCircle(100000.0),
        cornerType: Cesium.CornerType.ROUNDED,
        granularity: 2,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: polylineOutlieVolume,
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true,
          translucent: true,
        }),
      }),
    )
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(117, 38, 680000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

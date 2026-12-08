import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-10 GroundPolylineGeometry · 原文件 component/Two/Primitive/Cesium2_4_10GroundPolylineGeometry.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives(true)

    // 原示例叠加卫星底图和 Mars3D 地形。共享地图沿用当前底图与地形。
    // GroundPolylineGeometry
    const groundpolylineGeometry = new Cesium.GeometryInstance({
      geometry: new Cesium.GroundPolylineGeometry({
        positions: Cesium.Cartesian3.fromDegreesArray([119, 25.82, 119.1679, 25, 119, 26.84]),
        width: 4,
        //   granularity: 9999,
        loop: false, // 是否在第一个点跟最后一个点之间生成一条线，形成闭环
        arcType: Cesium.ArcType.GEODESIC,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.5)),
      },
    })

    primitives.add(
      new Cesium.GroundPolylinePrimitive({
        geometryInstances: [groundpolylineGeometry],
        appearance: new Cesium.PolylineMaterialAppearance({
          material: Cesium.Material.fromType('Color', {
            color: Cesium.Color.BLUE,
          }),
        }),
      }),
    )
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(119.1679, 25.82, 3000),
      orientation: {
        heading: 0,
        pitch: Cesium.Math.toRadians(-90),
        roll: Cesium.Math.toRadians(0),
      },
    })

    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

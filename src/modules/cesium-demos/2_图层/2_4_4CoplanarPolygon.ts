import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-4 共面多边形 · 原文件 component/Two/Primitive/Cesium2_4_4CoplanarPolygon.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives()

    // CoplanarPolygon 共面多边形，所有顶点都在一个平面上
    const coplanarPolygonGeometry = new Cesium.GeometryInstance({
      geometry: new Cesium.CoplanarPolygonGeometry({
        polygonHierarchy: new Cesium.PolygonHierarchy(
          Cesium.Cartesian3.fromDegreesArrayHeights([
            119, 27, 0, 121, 27, 0, 121, 25, 100000, 119, 25, 100000,
          ]),
        ),
        stRotation: 45, // 逆时针旋转角度
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.5)),
      },
    })
    // 第二种创建方法
    const coplanarPolygonGeometry1 = new Cesium.GeometryInstance({
      geometry: Cesium.CoplanarPolygonGeometry.fromPositions({
        positions: Cesium.Cartesian3.fromDegreesArrayHeights([
          116, 27, 0, 118, 27, 0, 118, 25, 100000, 116, 25, 100000,
        ]),
        stRotation: 90,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [coplanarPolygonGeometry, coplanarPolygonGeometry1],
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true,
          translucent: true,
          // closed: false,
          renderState: {
            lineWidth: Math.min(4.0, viewer.scene.maximumAliasedLineWidth),
          },
        }),
      }),
    )

    // outline
    const coplanarOutlinePolygonGeometry = new Cesium.GeometryInstance({
      geometry: new Cesium.CoplanarPolygonOutlineGeometry({
        polygonHierarchy: new Cesium.PolygonHierarchy(
          Cesium.Cartesian3.fromDegreesArrayHeights([
            119, 29, 0, 121, 29, 0, 121, 27, 100000, 119, 27, 100000,
          ]),
        ),
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })
    // 第二种创建方法
    const coplanarOutlinePolygonGeometry1 = new Cesium.GeometryInstance({
      geometry: Cesium.CoplanarPolygonOutlineGeometry.fromPositions({
        positions: Cesium.Cartesian3.fromDegreesArrayHeights([
          116, 29, 0, 118, 29, 0, 118, 27, 100000, 116, 27, 100000,
        ]),
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [coplanarOutlinePolygonGeometry1, coplanarOutlinePolygonGeometry],
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true,
          translucent: true,
          // closed: false,
          renderState: {
            lineWidth: Math.min(4.0, viewer.scene.maximumAliasedLineWidth),
          },
        }),
      }),
    )
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(120, 26, 360000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

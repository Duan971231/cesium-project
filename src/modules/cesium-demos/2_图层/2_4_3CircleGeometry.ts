import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-3 CircleGeometry · 原文件 component/Two/Primitive/Cesium2_4_3CircleGeometry.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives()

    const CircleGeometry = new Cesium.GeometryInstance({
      geometry: new Cesium.CircleGeometry({
        center: Cesium.Cartesian3.fromDegrees(119, 27),
        radius: 15000, // 单位 米
        //   ellipsoid: Cesium.Ellipsoid.WGS84,
        height: 1000,
        // granularity: Cesium.Math.RADIANS_PER_DEGREE, // 粒度
        //   extrudedHeight: 10000,
        vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
        stRotation: 0, // 逆时针旋转弧度
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.5)),
      },
    })
    const CircleGeometry1 = new Cesium.GeometryInstance({
      geometry: new Cesium.CircleGeometry({
        center: Cesium.Cartesian3.fromDegrees(118, 27),
        radius: 15000, // 单位 米
        //   ellipsoid: Cesium.Ellipsoid.WGS84,
        height: 0,
        // granularity: Cesium.Math.RADIANS_PER_DEGREE, // 粒度
        extrudedHeight: 10000,
        vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
        stRotation: 0, // 逆时针旋转弧度
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [CircleGeometry, CircleGeometry1],
        appearance: new Cesium.PerInstanceColorAppearance({
          // flat: true,
          translucent: true,
          // closed: false,
          renderState: {
            lineWidth: Math.min(4.0, viewer.scene.maximumAliasedLineWidth),
          },
        }),
      }),
    )

    // CircleOutline
    const circleOutlineGeometry1 = new Cesium.GeometryInstance({
      geometry: new Cesium.CircleOutlineGeometry({
        center: Cesium.Cartesian3.fromDegrees(119, 26),
        radius: 15000, // 单位 米
        //   ellipsoid: Cesium.Ellipsoid.WGS84,
        height: 1000,
        // granularity: Cesium.Math.RADIANS_PER_DEGREE, // 粒度
        //   extrudedHeight: 10000,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.2)),
      },
    })
    const circleOutlineGeometry = new Cesium.GeometryInstance({
      geometry: new Cesium.CircleOutlineGeometry({
        center: Cesium.Cartesian3.fromDegrees(118, 26),
        radius: 15000,
        height: 0,
        extrudedHeight: 10000, // 单位米
        numberOfVerticalLines: 32, // 在挤出圆的顶部和底部之间的线条数量
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })

    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [circleOutlineGeometry, circleOutlineGeometry1],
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
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(118.5, 26.5, 270000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

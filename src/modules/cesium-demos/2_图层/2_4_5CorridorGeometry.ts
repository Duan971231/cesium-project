import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-5 CorridorGeometry · 原文件 component/Two/Primitive/Cesium2_4_5CorridorGeometry.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives()

    // CorridorGeometry 走廊，通道
    const corridorGeometry = new Cesium.GeometryInstance({
      geometry: new Cesium.CorridorGeometry({
        positions: Cesium.Cartesian3.fromDegreesArray([119, 27, 118, 26, 119, 26, 118, 27]),
        width: 10000, // 单位， 米
        //   granularity: Cesium.Math.RADIANS_PER_DEGREE, // 粒度
        height: 0,
        extrudedHeight: 10000, // 边凸出高度
        /**
         * {@link Cesium.CornerType.ROUNDED} 默认值：圆润转角
         * {@link Cesium.CornerType.MITERED} 尖头转角
         * {@link Cesium.CornerType.BEVELED} 平头转角
         */
        // cornerType: Cesium.CornerType.ROUNDED,
        vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })

    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [corridorGeometry],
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
    const corridorOutlineGeometry = new Cesium.GeometryInstance({
      geometry: new Cesium.CorridorOutlineGeometry({
        positions: Cesium.Cartesian3.fromDegreesArray([119, 25, 118, 24, 119, 24, 118, 25]),
        width: 10000, // 单位， 米
        //   granularity: Cesium.Math.RADIANS_PER_DEGREE, // 粒度
        height: 0,
        extrudedHeight: 10000, // 边凸出高度
        /**
         * {@link Cesium.CornerType.ROUNDED} 默认值：圆润转角
         * {@link Cesium.CornerType.MITERED} 尖头转角
         * {@link Cesium.CornerType.BEVELED} 平头转角
         */
        // cornerType: Cesium.CornerType.ROUNDED,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })

    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [corridorOutlineGeometry],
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
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(118.5, 26.5, 300000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

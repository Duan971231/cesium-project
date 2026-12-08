import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-6 CylinderGeometry · 原文件 component/Two/Primitive/Cesium2_4_6CylinderGeometry.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives()

    // CylinderGeometry
    const cylinderGeometry = new Cesium.GeometryInstance({
      geometry: new Cesium.CylinderGeometry({
        length: 100000, // 圆柱体的长度
        topRadius: 30000, // 圆柱体顶部的半径
        bottomRadius: 30000, // 圆柱体底部的半径
        vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
        slices: 128, // 圆柱体周边的边数，默认128
      }),
      modelMatrix: Cesium.Matrix4.multiplyByTranslation(
        Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(119.0, 27.0)),
        new Cesium.Cartesian3(0.0, 0.0, 1000),
        new Cesium.Matrix4(),
      ),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.5)),
      },
    })

    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [cylinderGeometry],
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
    const cylinderOutlineGeometry = new Cesium.GeometryInstance({
      geometry: new Cesium.CylinderOutlineGeometry({
        length: 100000, // 圆柱体的长度
        topRadius: 0, // 圆柱体顶部的半径
        bottomRadius: 30000, // 圆柱体底部的半径
        slices: 128, // 圆柱体周边的边数，默认128
        numberOfVerticalLines: 16, // 在圆柱体的顶部和底部之间绘制的线条数，默认16
      }),
      modelMatrix: Cesium.Matrix4.multiplyByTranslation(
        Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(118.0, 27.0)),
        new Cesium.Cartesian3(0.0, 0.0, 1000),
        new Cesium.Matrix4(),
      ),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.5)),
      },
    })

    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [cylinderOutlineGeometry],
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
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(118.5, 27, 350000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-11 PlaneGeometry · 原文件 component/Two/Primitive/Cesium2_4_11PlaneGeometry.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives()

    // PlaneGeometry
    const planeGemoetry = new Cesium.GeometryInstance({
      geometry: new Cesium.PlaneGeometry({
        vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
      }),
      modelMatrix: Cesium.Matrix4.multiplyByUniformScale(
        Cesium.Matrix4.multiplyByTranslation(
          Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(119.0, 27.0)),
          new Cesium.Cartesian3(0.0, 0.0, 0),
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
        geometryInstances: [planeGemoetry],
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true, // 是否统一着色
          translucent: true,
          // closed: true,
          renderState: {
            lineWidth: Math.min(4.0, viewer.scene.maximumAliasedLineWidth),
          },
        }),
      }),
    )

    // outline
    const planeOutlineGemoetry = new Cesium.GeometryInstance({
      geometry: new Cesium.PlaneOutlineGeometry(),
      modelMatrix: Cesium.Matrix4.multiplyByUniformScale(
        Cesium.Matrix4.multiplyByTranslation(
          Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(118.5, 27.0)),
          new Cesium.Cartesian3(0.0, 0.0, 0),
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
        geometryInstances: [planeOutlineGemoetry],
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true, // 是否统一着色
          translucent: true,
          // closed: true,
          renderState: {
            lineWidth: Math.min(4.0, viewer.scene.maximumAliasedLineWidth),
          },
        }),
      }),
    )
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(119, 27, 220000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

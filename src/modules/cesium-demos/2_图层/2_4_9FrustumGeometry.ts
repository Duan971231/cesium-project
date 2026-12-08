import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-9 FrustumGeometry · 原文件 component/Two/Primitive/Cesium2_4_9FrustumGeometry.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives()

    //FrustumGeometry

    const frustum = new Cesium.PerspectiveFrustum({
      fov: Math.PI / 3, //视野角度
      aspectRatio: 16 / 9, // 宽高比
      near: 1.0, // 近平面距离
      far: 100000, // 远平面距离
      xOffset: 0, //
      yOffset: 0,
    })
    const frustum1 = new Cesium.OrthographicFrustum({
      width: 50000,
      aspectRatio: 1.0,
      near: 1.0,
      far: 100000,
    })
    const frustumGeometry = new Cesium.GeometryInstance({
      geometry: new Cesium.FrustumGeometry({
        frustum: frustum,
        origin: Cesium.Cartesian3.fromDegrees(119, 27),
        orientation: Cesium.Quaternion.IDENTITY,
        vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.5)),
      },
    })
    const frustumGeometry1 = new Cesium.GeometryInstance({
      geometry: new Cesium.FrustumGeometry({
        frustum: frustum1,
        origin: Cesium.Cartesian3.fromDegrees(118, 27),
        orientation: Cesium.Quaternion.IDENTITY,
        vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.5)),
      },
    })

    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [frustumGeometry, frustumGeometry1],
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true, // 是否统一着色
          translucent: true,
          // closed: true,
          renderState: {
            lineWidth: Math.min(4.0, viewer.scene.maximumAliasedLineWidth),
          },
        }),
        shadows: Cesium.ShadowMode.DISABLED,
      }),
    )

    // outline
    const frustumOutlineGeometry = new Cesium.GeometryInstance({
      geometry: new Cesium.FrustumOutlineGeometry({
        frustum: frustum,
        origin: Cesium.Cartesian3.fromDegrees(119, 26),
        orientation: Cesium.Quaternion.IDENTITY,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.5)),
      },
    })
    const frustumOutlineGeometry1 = new Cesium.GeometryInstance({
      geometry: new Cesium.FrustumOutlineGeometry({
        frustum: frustum1,
        origin: Cesium.Cartesian3.fromDegrees(118, 26),
        orientation: Cesium.Quaternion.IDENTITY,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.5)),
      },
    })

    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [frustumOutlineGeometry, frustumOutlineGeometry1],
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true, // 是否统一着色
          translucent: true,
          // closed: true,
          renderState: {
            lineWidth: Math.min(4.0, viewer.scene.maximumAliasedLineWidth),
          },
        }),
        shadows: Cesium.ShadowMode.DISABLED,
      }),
    )
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(119, 27, 380000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

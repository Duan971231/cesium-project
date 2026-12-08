import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 5-2-3 移动视锥体 · component/Five/Cesium5_2_3MoveFrustum.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()
    let frame = 0
    scope.own(() => cancelAnimationFrame(frame))

    // 地图视野定位
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(-75.59777, 40.03883, 3000),
    })

    let primitive: Cesium.Primitive

    const positions = {
      x: -75.59777,
      y: 40.03883,
      z: 3000,
    }
    initFrustum()

    function initFrustum() {
      // 初始参数
      const fov = 45
      const aspectRatio = 1920 / 1080
      const near = 1.0
      const far = 2000.0

      const position = Cesium.Cartesian3.fromDegrees(positions.x, positions.y, positions.z)
      const heading = Cesium.Math.toRadians(0)
      const pitch = Cesium.Math.toRadians(0)
      const roll = Cesium.Math.toRadians(135)

      const hpr = new Cesium.HeadingPitchRoll(heading, pitch, roll)
      const orientation = Cesium.Transforms.headingPitchRollQuaternion(position, hpr)

      const frustum = new Cesium.PerspectiveFrustum({
        fov: Cesium.Math.toRadians(fov),
        aspectRatio: aspectRatio,
        near: near,
        far: far,
      })

      const instanceGeo = new Cesium.GeometryInstance({
        geometry: new Cesium.FrustumGeometry({
          frustum: frustum,
          origin: Cesium.Cartesian3.ZERO, // 原点
          // orientation: Cesium.Quaternion.IDENTITY, // 初始无旋转
          orientation: orientation,
          vertexFormat: Cesium.VertexFormat.POSITION_ONLY,
        }),
        attributes: {
          color: Cesium.ColorGeometryInstanceAttribute.fromColor(
            new Cesium.Color(1.0, 0.0, 0.0, 0.3),
          ),
        },
      })

      const initialModelMatrix = Cesium.Transforms.eastNorthUpToFixedFrame(position)
      console.log('initialModelMatrix', initialModelMatrix)

      primitive = scope.primitives().add(
        new Cesium.Primitive({
          geometryInstances: instanceGeo,
          appearance: new Cesium.PerInstanceColorAppearance({
            translucent: true,
            closed: true,
          }),
          modelMatrix: initialModelMatrix, // 初始位置矩阵
        }),
      )

      animate()
    }

    function animate() {
      positions.y += 0.0001
      const newPosition = Cesium.Cartesian3.fromDegrees(positions.x, positions.y, positions.z)
      primitive.modelMatrix = Cesium.Transforms.eastNorthUpToFixedFrame(newPosition)
      frame = requestAnimationFrame(animate)
    }

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

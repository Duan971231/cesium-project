import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-2 BoxGeometry · 原文件 component/Two/Primitive/Cesium2_4_2BoxGeometry.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives()

    /**
     * geometyInstance 的 geometry 类型
     * {@link Cesium.BoxGeometry}
     * {@link Cesium.BoxOutlineGeometry}
     */

    const primitiveCollection = primitives

    /** 第一种创建 */
    const boxGeometry = new Cesium.GeometryInstance({
      geometry: new Cesium.BoxGeometry({
        maximum: new Cesium.Cartesian3(1, 1, 1),
        minimum: new Cesium.Cartesian3(-1, -1, -1),
        vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
      }),
      modelMatrix: Cesium.Matrix4.multiplyByUniformScale(
        Cesium.Matrix4.multiplyByTranslation(
          Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(119.0, 37.0)),
          new Cesium.Cartesian3(0.0, 0.0, 1000),
          new Cesium.Matrix4(),
        ),
        9000,
        new Cesium.Matrix4(),
      ),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })
    /** 第二种创建*/
    const localPoints = [
      new Cesium.Cartesian3(-9000, -9000, -9000), // 最小角点
      new Cesium.Cartesian3(9000, 9000, 9000), // 最大角点
    ] // 最小点，跟最大点
    const aabb = Cesium.AxisAlignedBoundingBox.fromPoints(localPoints)
    const boxGeometry2 = new Cesium.GeometryInstance({
      geometry: Cesium.BoxGeometry.fromAxisAlignedBoundingBox(aabb),
      modelMatrix: Cesium.Matrix4.multiplyByTranslation(
        Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(119.0, 37.0)),
        new Cesium.Cartesian3(0.0, 0.0, 25000),
        new Cesium.Matrix4(),
      ),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.5)),
      },
    })

    /** 第三种创建 */
    const boxGeometry3 = new Cesium.GeometryInstance({
      geometry: Cesium.BoxGeometry.fromDimensions({
        dimensions: new Cesium.Cartesian3(18000, 18000, 18000), // 盒子的长宽高
        vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
      }),
      modelMatrix: Cesium.Matrix4.multiplyByTranslation(
        Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(119.0, 37.0)),
        new Cesium.Cartesian3(0.0, 0.0, 50000),
        new Cesium.Matrix4(),
      ),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.1)),
      },
    })

    primitiveCollection.add(
      new Cesium.Primitive({
        geometryInstances: [boxGeometry, boxGeometry2, boxGeometry3],
        appearance: new Cesium.PerInstanceColorAppearance({
          translucent: true,
          closed: true,
        }),
      }),
    )

    /** BoxOutlineGeometry */
    const boxOutlineGeometry = new Cesium.GeometryInstance({
      geometry: new Cesium.BoxOutlineGeometry({
        maximum: new Cesium.Cartesian3(1, 1, 1),
        minimum: new Cesium.Cartesian3(-1, -1, -1),
      }),
      modelMatrix: Cesium.Matrix4.multiplyByUniformScale(
        Cesium.Matrix4.multiplyByTranslation(
          Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(118.0, 37.0)),
          new Cesium.Cartesian3(0.0, 0.0, 1000),
          new Cesium.Matrix4(),
        ),
        9000,
        new Cesium.Matrix4(),
      ),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })
    const outlineBounds = Cesium.AxisAlignedBoundingBox.fromPoints(localPoints)
    const boxOutlineGeometry2 = new Cesium.GeometryInstance({
      geometry: Cesium.BoxOutlineGeometry.fromAxisAlignedBoundingBox(outlineBounds),
      modelMatrix: Cesium.Matrix4.multiplyByTranslation(
        Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(118.0, 37.0)),
        new Cesium.Cartesian3(0.0, 0.0, 25000),
        new Cesium.Matrix4(),
      ),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.5)),
      },
    })
    const boxOutlineGeometry3 = new Cesium.GeometryInstance({
      geometry: Cesium.BoxOutlineGeometry.fromDimensions({
        dimensions: new Cesium.Cartesian3(18000, 18000, 18000), // 盒子的长宽高
      }),
      modelMatrix: Cesium.Matrix4.multiplyByTranslation(
        Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(118.0, 37.0)),
        new Cesium.Cartesian3(0.0, 0.0, 50000),
        new Cesium.Matrix4(),
      ),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.1)),
      },
    })

    primitiveCollection.add(
      new Cesium.Primitive({
        geometryInstances: [boxOutlineGeometry, boxOutlineGeometry2, boxOutlineGeometry3],
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true,
          translucent: true,
          renderState: {
            lineWidth: Math.min(4.0, viewer.scene.maximumAliasedLineWidth),
          },
        }),
      }),
    )
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(119, 37, 180000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

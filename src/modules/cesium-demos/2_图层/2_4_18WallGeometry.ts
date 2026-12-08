import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-18 WallGeometry · 原文件 component/Two/Primitive/Cesium2_4_18WallGeometry.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives()

    // WallGeometry
    const wall = new Cesium.GeometryInstance({
      geometry: new Cesium.WallGeometry({
        positions: Cesium.Cartesian3.fromDegreesArrayHeights([
          119, 27, 100000, 119, 28, 100000, 115, 26, 10000,
        ]),
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: wall,
        appearance: new Cesium.MaterialAppearance({
          flat: true,
          material: Cesium.Material.fromType(Cesium.Material.GridType, {
            color: Cesium.Color.RED,
            cellAlpha: 0.5,
            lineCount: new Cesium.Cartesian2(2, 1), // 定义网格线的横竖数量
            //   lineThickness: new Cesium.Cartesian2(2, 2), // 定义网格线粗细
            //   lineOffset: new Cesium.Cartesian2(0.5, 0.5), // 偏移，让网格不在边界上
          }),
        }),
      }),
    )

    const wallOutline = new Cesium.GeometryInstance({
      geometry: new Cesium.WallOutlineGeometry({
        positions: Cesium.Cartesian3.fromDegreesArrayHeights([
          119, 28, 100000, 119, 29, 100000, 115, 27, 10000,
        ]),
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: wallOutline,
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true,
          translucent: true,
          // closed: true,
        }),
      }),
    )
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(117, 27, 620000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

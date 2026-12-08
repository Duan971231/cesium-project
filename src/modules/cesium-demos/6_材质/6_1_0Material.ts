import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 6-1-0 材质简介 · component/Six/Cesium6_1_0Material.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    // Entity -> MaterialProperty
    // Primitive -> appearance(Material)

    // 1、Material类专为Appearance类而生，用于修改Primitive的几何对象材质。
    // 2、MaterialProperty类专为Entity类而生，用于修改Entity的几何对象材质。

    // -------------------------------------------------------------------Material----------------------------------------------------------------------
    // 使用Fabric JSON定义材质
    const material = new Cesium.Material({
      fabric: {
        type: 'Color', // 内置材质类型
        uniforms: {
          color: new Cesium.Color(1.0, 1.0, 0.0, 1.0), // 黄色
        },
      },
    })

    // 或使用内置简写
    // const material = Cesium.Material.fromType("Color", {
    //   color: Cesium.Color.RED
    // });

    const primitive = new Cesium.Primitive({
      geometryInstances: new Cesium.GeometryInstance({
        id: 'polygon',
        geometry: new Cesium.PolygonGeometry({
          polygonHierarchy: new Cesium.PolygonHierarchy(
            Cesium.Cartesian3.fromDegreesArray([119, 27, 130, 25, 119, 25]),
          ),
        }),
      }),
      appearance: new Cesium.MaterialAppearance({
        material: material,
      }),
    })

    scope.primitives().add(primitive)
    // -------------------------------------------------------------------Material----------------------------------------------------------------------

    // -------------------------------------------------------------------MaterialProperty----------------------------------------------------------------------
    const entity = scope.addEntity({
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArray([119, 32, 130, 29, 119, 29]),
      },
    })

    if (entity?.polygon) {
      entity.polygon.material = new Cesium.ImageMaterialProperty({
        image: import.meta.env.BASE_URL + 'demos/images/icon.png',
        repeat: new Cesium.Cartesian2(10, 5),
        transparent: true,
      })
    }
    // -------------------------------------------------------------------MaterialProperty----------------------------------------------------------------------
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(124, 29, 1800000) })
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

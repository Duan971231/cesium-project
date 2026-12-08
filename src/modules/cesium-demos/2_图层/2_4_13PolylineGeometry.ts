import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-13 PolylineGeometry · 原文件 component/Two/Primitive/Cesium2_4_13PolylineGeometry.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives()

    // PolylineGeometry
    const polyline = new Cesium.GeometryInstance({
      geometry: new Cesium.PolylineGeometry({
        positions: Cesium.Cartesian3.fromDegreesArray([119, 35, 119, 20]),
        width: 5,
        //   colors: [Cesium.Color.RED, Cesium.Color.BLUE],
        arcType: Cesium.ArcType.NONE,
        //   granularity: Cesium.Math.RADIANS_PER_DEGREE,
        //   vertexFormat: Cesium.PolylineMaterialAppearance.VERTEX_FORMAT,

        //   vertexFormat: Cesium.VertexFormat.POSITION_ONLY,
        //   colorsPerVertex: true, // 整个线段上进行插值渐变
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
      },
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [polyline],
        appearance: new Cesium.PolylineColorAppearance({
          translucent: true,
        }),
        //   appearance: new Cesium.PolylineMaterialAppearance({
        //     material: Cesium.Material.fromType(Cesium.Material.PolylineGlowType),
        //   }),
      }),
    )

    // 网格
    const gridpolyline = new Cesium.GeometryInstance({
      geometry: new Cesium.PolylineGeometry({
        positions: Cesium.Cartesian3.fromDegreesArray([118.5, 35, 118.5, 20]),
        width: 50,
        arcType: Cesium.ArcType.NONE,
      }),
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [gridpolyline],
        appearance: new Cesium.PolylineMaterialAppearance({
          translucent: true,
          material: Cesium.Material.fromType(Cesium.Material.GridType, {
            color: Cesium.Color.RED,
            cellAlpha: 0.5,
            lineCount: new Cesium.Cartesian2(20, 5), // 定义网格线的横竖数量
            lineThickness: new Cesium.Cartesian2(2, 2), // 定义网格线粗细
            lineOffset: new Cesium.Cartesian2(0.5, 0.5), // 偏移，让网格不在边界上
          }),
        }),
      }),
    )

    // outline
    const outlinepolyline = new Cesium.GeometryInstance({
      geometry: new Cesium.PolylineGeometry({
        positions: Cesium.Cartesian3.fromDegreesArray([118, 35, 118, 20]),
        width: 5,
        arcType: Cesium.ArcType.NONE,
      }),
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [outlinepolyline],
        appearance: new Cesium.PolylineMaterialAppearance({
          translucent: true,
          material: Cesium.Material.fromType(Cesium.Material.PolylineOutlineType, {
            color: Cesium.Color.RED,
            outlineColor: Cesium.Color.WHITE,
            outlineWidth: 4,
          }),
        }),
      }),
    )

    // iamge
    const imagepolyline = new Cesium.GeometryInstance({
      geometry: new Cesium.PolylineGeometry({
        positions: Cesium.Cartesian3.fromDegreesArray([117.5, 35, 117.5, 20]),
        width: 50,
        arcType: Cesium.ArcType.NONE,
      }),
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [imagepolyline],
        appearance: new Cesium.PolylineMaterialAppearance({
          translucent: true,
          material: Cesium.Material.fromType(Cesium.Material.ImageType, {
            image: import.meta.env.BASE_URL + 'demos/dhs.jpeg',
            repeat: new Cesium.Cartesian2(100, 1),
            color: Cesium.Color.RED,
            transparent: true,
          }),
        }),
      }),
    )

    // glow
    const glowpolyline = new Cesium.GeometryInstance({
      geometry: new Cesium.PolylineGeometry({
        positions: Cesium.Cartesian3.fromDegreesArray([117, 35, 117, 20]),
        width: 10,
        arcType: Cesium.ArcType.NONE,
      }),
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [glowpolyline],
        appearance: new Cesium.PolylineMaterialAppearance({
          translucent: true,
          material: Cesium.Material.fromType(Cesium.Material.PolylineGlowType, {
            color: Cesium.Color.CYAN, // 发光颜色
            glowPower: 1, // 发光强度
            taperPower: 0.1, // 锥形衰减功率
          }),
        }),
      }),
    )

    //   Strip
    const strippolyline = new Cesium.GeometryInstance({
      geometry: new Cesium.PolylineGeometry({
        positions: Cesium.Cartesian3.fromDegreesArray([116.5, 35, 116.5, 20]),
        width: 10,
        arcType: Cesium.ArcType.NONE,
      }),
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: strippolyline,
        appearance: new Cesium.PolylineMaterialAppearance({
          translucent: true,
          material: Cesium.Material.fromType(Cesium.Material.StripeType, {
            evenColor: Cesium.Color.WHITE, // 偶数条纹颜色
            oddColor: Cesium.Color.BLACK, // 奇数条纹颜色
            repeat: 5, // 重复次数
            orientation: Cesium.StripeOrientation.VERTICAL, // 条纹方向
          }),
        }),
      }),
    )

    //   Strip
    const strippolyline1 = new Cesium.GeometryInstance({
      geometry: new Cesium.PolylineGeometry({
        positions: Cesium.Cartesian3.fromDegreesArray([116, 35, 116, 20]),
        width: 10,
        arcType: Cesium.ArcType.NONE,
      }),
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: strippolyline1,
        appearance: new Cesium.PolylineMaterialAppearance({
          translucent: true,
          material: Cesium.Material.fromType(Cesium.Material.StripeType, {
            evenColor: Cesium.Color.WHITE, // 偶数条纹颜色
            oddColor: Cesium.Color.BLACK, // 奇数条纹颜色
            repeat: 5, // 重复次数
            orientation: Cesium.StripeOrientation.HORIZONTAL, // 条纹方向
          }),
        }),
      }),
    )
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(116, 28, 2600000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

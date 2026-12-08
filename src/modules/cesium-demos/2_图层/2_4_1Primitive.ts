import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-4-1 Primitive · 原文件 component/Two/Primitive/Cesium2_4_1Primitive.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const primitives = scope.primitives()

    /** 完整的Primitive例子
    new Cesium.Primitive({
      geometryInstances: new Cesium.GeometryInstance({
        geometry: [], // 详情见下
        modelMatrix: Cesium.Matrix4.IDENTITY, // 转换矩阵
        id: '', // 唯一标识
        attributes: {
          // 主要是颜色
          color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
        },
      }),
      appearance: new Cesium.Appearance({
        flat: true, // 平面着色， false,颜色过度，平滑着色
        translucent: true, // 是否半透明
        closed: false, //
        material: Cesium.Material.fromType('Color', {
          color: Cesium.Color.RED,
        }),
      }), // 详情见下
      show: true, // 是否显示
      modelMatrix: Cesium.Matrix4.IDENTITY, // 转换矩阵
      vertexCacheOptimize: false, // 如果为true，则为顶点着色器之前和之后的缓存优化几何顶点。
      interleave: false, //当 true 时，将交错几何图形顶点属性，这可以稍微改善渲染性能，但会增加加载时间
      compressVertices: true, //当 true 时，将压缩几何顶点，这将节省内存。
      releaseGeometryInstances: true, // 如果为 true ，则该原语不保留对输入的 geometryInstances 的引用以节省内存。
      allowPicking: true, // 如果为 true ，则只能使用 Scene＃pick 来拾取每个几何实例。如果 false ，则保存GPU内存。
      cull: true, // 如果为 true ，则渲染器视锥和水平视点将根据图元的边界体积来选择它
      asynchronous: true, // 是否异步创建，默认true
      shadows: Cesium.ShadowMode.DISABLED, // 用于确定是否投射或接受投影
    });
   */
    // Primitive
    // 多边形
    const polygonInstance = new Cesium.GeometryInstance({
      id: {
        name: 'polygon',
      },
      geometry: new Cesium.PolygonGeometry({
        vertexFormat: Cesium.PerInstanceColorAppearance.VERTEX_FORMAT,
        polygonHierarchy: new Cesium.PolygonHierarchy(
          Cesium.Cartesian3.fromDegreesArray([-120, 40, -120, 30, -110, 30, -110, 40]),
        ),
        // extrudedHeight:2000
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED.withAlpha(0.5)),
      },
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [polygonInstance],
        appearance: new Cesium.PerInstanceColorAppearance(),
      }),
    )

    // 线
    const lineInstance = new Cesium.GeometryInstance({
      id: {
        name: 'line',
      },
      geometry: new Cesium.PolylineGeometry({
        positions: Cesium.Cartesian3.fromDegreesArray([-100, 40, -90, 40, -120, 60]),
        width: 15,
        vertexFormat: Cesium.PolylineColorAppearance.VERTEX_FORMAT,
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(
          Cesium.Color.fromCssColorString('#001aff').withAlpha(0.5),
        ),
      },
    })
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: [lineInstance],
        appearance: new Cesium.PolylineColorAppearance(),
      }),
    )

    // 发光的线
    primitives.add(
      new Cesium.Primitive({
        geometryInstances: new Cesium.GeometryInstance({
          geometry: new Cesium.PolylineGeometry({
            positions: Cesium.Cartesian3.fromDegreesArray([-110, 40, -100, 40, -130, 60]),
            width: 20.0,
            vertexFormat: Cesium.PolylineMaterialAppearance.VERTEX_FORMAT,
            arcType: Cesium.ArcType.NONE,
          }),
          id: {
            name: '发光的线',
          },
        }),
        appearance: new Cesium.PolylineMaterialAppearance({
          material: Cesium.Material.fromType(Cesium.Material.PolylineGlowType, {
            color: new Cesium.Color(1.0, 0.0, 0.0, 1.0),
          }),
        }),
      }),
    )
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(-110, 44, 5800000) })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 4-1-6 水域面 · component/Four/Cesium4_1_6WaterMaterail.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    viewer.scene.globe.depthTestAgainstTerrain = false

    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(90.5, 29.5, 60000.0),
      orientation: {
        heading: Cesium.Math.toRadians(0.0), //默认朝北0度，顺时针方向，东是90度
        pitch: Cesium.Math.toRadians(-90), //默认朝下看-90,0为水平看，
        roll: Cesium.Math.toRadians(0), //默认0
      },
    })

    const waterFace = [90.0, 30.0, 0, 91.0, 30.0, 0, 91.0, 29.0, 0, 90.0, 29.0, 0]

    const waterPrimitive = new Cesium.GroundPrimitive({
      show: true, // 默认隐藏
      allowPicking: false,
      geometryInstances: new Cesium.GeometryInstance({
        geometry: new Cesium.PolygonGeometry({
          polygonHierarchy: new Cesium.PolygonHierarchy(
            Cesium.Cartesian3.fromDegreesArrayHeights(waterFace),
          ),
          vertexFormat: Cesium.EllipsoidSurfaceAppearance.VERTEX_FORMAT, // 重要：确保顶点格式正确
          // perPositionHeight: true,
          height: 0,
        }),
      }),
      appearance: new Cesium.EllipsoidSurfaceAppearance({
        material: new Cesium.Material({
          fabric: {
            type: 'Water',
            uniforms: {
              baseWaterColor: new Cesium.Color(0.2, 0.3, 0.6, 1.0), // 基础水色
              normalMap: import.meta.env.BASE_URL + 'demos/waterNormals.jpg',
              frequency: 1000.0,
              animationSpeed: 0.01,
              amplitude: 10.0,
              blendColor: new Cesium.Color(0.0, 0.1, 0.2, 0.5), // 混合颜色
              specularIntensity: 0.5, // 镜面反射强度
            },
          },
        }),
      }),
    })
    scope.primitives(true).add(waterPrimitive)
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

// 原 Vue 脚本对照，保留原注释和独立 Viewer 的初始化参数。
// import * as Cesium from 'cesium';
// import { onBeforeUnmount, onMounted, onUnmounted } from 'vue';
//
// import { dCesiumMap } from '@/views/Cesium/map/CesiumMap';
//
// let dMap: dCesiumMap | undefined;
// onMounted(() => {
//   dMap = new dCesiumMap('custom1-1-1Container', {
//     initImageryLayer: true,
//     // sceneMode: Cesium.SceneMode.SCENE3D, // 初始场景模式
//   });
//   if (!dMap.viewer) return;
//   const viewer: Cesium.Viewer = dMap.viewer;
//   console.log('viewer', viewer);
//
//   // 也可以是Nginx代理的
//   dMap.viewer.scene.setTerrain(
//     new Cesium.Terrain(Cesium.CesiumTerrainProvider.fromUrl('http://data.mars3d.cn/terrain'))
//   );
//   dMap.changeImageryLayers('gd_3', 'https://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}');
//
//   viewer.scene.globe.depthTestAgainstTerrain = false;
//
//   viewer.camera.flyTo({
//     destination: Cesium.Cartesian3.fromDegrees(90.5, 29.5, 60000.0),
//     orientation: {
//       heading: Cesium.Math.toRadians(0.0), //默认朝北0度，顺时针方向，东是90度
//       pitch: Cesium.Math.toRadians(-90), //默认朝下看-90,0为水平看，
//       roll: Cesium.Math.toRadians(0), //默认0
//     },
//   });
//
//   const waterFace = [90.0, 30.0, 0, 91.0, 30.0, 0, 91.0, 29.0, 0, 90.0, 29.0, 0];
//
//   const waterPrimitive = new Cesium.GroundPrimitive({
//     show: true, // 默认隐藏
//     allowPicking: false,
//     geometryInstances: new Cesium.GeometryInstance({
//       geometry: new Cesium.PolygonGeometry({
//         polygonHierarchy: new Cesium.PolygonHierarchy(Cesium.Cartesian3.fromDegreesArrayHeights(waterFace)),
//         vertexFormat: Cesium.EllipsoidSurfaceAppearance.VERTEX_FORMAT, // 重要：确保顶点格式正确
//         // perPositionHeight: true,
//         height: 0,
//       }),
//     }),
//     appearance: new Cesium.EllipsoidSurfaceAppearance({
//       material: new Cesium.Material({
//         fabric: {
//           type: 'Water',
//           uniforms: {
//             baseWaterColor: new Cesium.Color(0.2, 0.3, 0.6, 1.0), // 基础水色
//             normalMap: Cesium.buildModuleUrl('/waterNormals.jpg'),
//             frequency: 1000.0,
//             animationSpeed: 0.01,
//             amplitude: 10.0,
//             blendColor: new Cesium.Color(0.0, 0.1, 0.2, 0.5), // 混合颜色
//             specularIntensity: 0.5, // 镜面反射强度
//           },
//         },
//       }),
//     }),
//   });
//   viewer.scene.primitives.add(waterPrimitive);
// });
//
// onUnmounted(() => {
//   dMap = undefined;
// });
//
// onBeforeUnmount(() => {
//   if (dMap) {
//     dMap.destroy();
//     dMap = undefined;
//   }
// });

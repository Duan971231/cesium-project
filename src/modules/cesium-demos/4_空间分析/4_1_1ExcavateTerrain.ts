import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 4-1-1 地形开挖 · component/Four/Cesium4_1_1ExcavateTerrain.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, true)
    scope.check()
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(116.304, 39.9001, 240) })
    const positions = Cesium.Cartesian3.fromDegreesArray([
      116.303679, 39.899844, 116.304338, 39.899844, 116.304338, 39.900341, 116.303679, 39.900341,
    ])
    const heights = (
      await Cesium.sampleTerrainMostDetailed(
        viewer.terrainProvider,
        positions.map((p) => Cesium.Cartographic.fromCartesian(p)),
      )
    ).map((p) => p.height)
    scope.check()
    if (!heights.every(Number.isFinite)) throw new Error('无法获取开挖边界高程')
    const globe: { clippingPolygons?: Cesium.ClippingPolygonCollection | undefined } =
      viewer.scene.globe
    if (globe.clippingPolygons || !Cesium.ClippingPolygonCollection.isSupported(viewer.scene))
      throw new Error('已有裁切区域或当前设备不支持裁切')
    const clip = new Cesium.ClippingPolygonCollection({
      polygons: [new Cesium.ClippingPolygon({ positions })],
    })
    globe.clippingPolygons = clip
    scope.own(() => {
      if (!viewer.isDestroyed() && globe.clippingPolygons === clip)
        globe.clippingPolygons = undefined
    })
    const floor = Math.min(...heights) - 30
    scope.addEntity({
      polygon: {
        hierarchy: positions,
        height: floor,
        material: new Cesium.ImageMaterialProperty({
          image: import.meta.env.BASE_URL + 'demos/ter_analysis/excavationregion_side.jpg',
        }),
      },
    })
    scope.addEntity({
      wall: {
        positions: [...positions, positions[0]!],
        maximumHeights: [...heights, heights[0]!],
        minimumHeights: positions.concat(positions[0]!).map(() => floor),
        material: new Cesium.ImageMaterialProperty({
          image: import.meta.env.BASE_URL + 'demos/ter_analysis/excavationregion_top.jpg',
        }),
      },
    })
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
// import { ExcavateTerrain } from '@/views/Cesium/typescript/excavateTerrain';
//
// let dMap: dCesiumMap | undefined;
// onMounted(() => {
//   dMap = new dCesiumMap('custom1-1-1Container', {
//     initImageryLayer: true,
//     sceneMode: Cesium.SceneMode.SCENE3D,
//   });
//   if (!dMap.viewer) return;
//   const viewer: Cesium.Viewer = dMap.viewer;
//   console.log('viewer', viewer);
//
//   console.log(
//     Cesium.Cartographic.fromCartesian(new Cesium.Cartesian3(-2409728.6420393116, 4694838.793290997, 3570221.295666795)),
//     Cesium.Cartographic.fromCartesian(new Cesium.Cartesian3(-2409788.2788523836, 4694808.716559992, 3570220.598452356)),
//     Cesium.Cartographic.fromCartesian(new Cesium.Cartesian3(-2409813.389689466, 4694859.279606352, 3570137.7191554685)),
//     Cesium.Cartographic.fromCartesian(new Cesium.Cartesian3(-2409755.7791936737, 4694886.737790491, 3570140.4776008143))
//   );
//
//   dMap.viewer.scene.terrainProvider = new Cesium.EllipsoidTerrainProvider({});
//   // 也可以是Nginx代理的
//   dMap.viewer.scene.setTerrain(
//     new Cesium.Terrain(Cesium.CesiumTerrainProvider.fromUrl('http://data.mars3d.cn/terrain'))
//   );
//   dMap.changeImageryLayers('gd_3', 'https://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}');
//
//   // 1. 开启地形深度检测
//   viewer.scene.globe.depthTestAgainstTerrain = true; // 关键！
//
//   viewer.camera.setView({
//     destination: Cesium.Cartesian3.fromDegrees(116.304, 39.9001, 200),
//   });
//
//   const mr = Cesium.Cartesian3.fromDegreesArrayHeights([
//     116.303679, 39.899844, 4.45, 116.304338, 39.899844, 4.45, 116.304338, 39.900341, 4.45, 116.303679, 39.900341, 4.45,
//   ]);
//
//   setTimeout(() => {
//     new ExcavateTerrain(viewer, {
//       positions: mr,
//       height: 30,
//       bottom: '/ter_analysis/excavationregion_side.jpg',
//       side: '/ter_analysis/excavationregion_top.jpg',
//     });
//   }, 3000);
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

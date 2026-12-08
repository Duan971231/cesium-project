import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-2-2 夸张地形 · 原文件 component/Two/Cesium2_2_2.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const url = import.meta.env['VITE_DEMO_TERRAIN_URL'] || 'https://data.mars3d.cn/terrain'
    const terrain = await Cesium.CesiumTerrainProvider.fromUrl(url)
    scope.check()
    const previous = viewer.terrainProvider
    const scene = viewer.scene
    const exaggeration = scene.verticalExaggeration
    scope.own(() => {
      if (viewer.isDestroyed()) return
      if (viewer.terrainProvider === terrain) viewer.terrainProvider = previous
      scene.verticalExaggeration = exaggeration
    })
    viewer.terrainProvider = terrain
    scene.verticalExaggeration = 10
    const provider = new Cesium.UrlTemplateImageryProvider({
      url: 'https://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
    })
    const layer = viewer.imageryLayers.addImageryProvider(provider)
    scope.own(() => {
      if (!viewer.isDestroyed()) viewer.imageryLayers.remove(layer)
    })
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(86.93, 27.7, 85000),
      orientation: { heading: 0, pitch: Cesium.Math.toRadians(-45), roll: 0 },
    })
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

// 原 Vue 脚本参考（保留原参数、注释和演示写法，密钥已移除）。
// import * as Cesium from 'cesium';
// import { onBeforeUnmount, onMounted, onUnmounted } from 'vue';
//
// import { dCesiumMap } from '@/views/Cesium/map/CesiumMap';
//
// let dMap: dCesiumMap | undefined;
// onMounted(() => {
//   dMap = new dCesiumMap('custom1-1-1Container', {
//     initImageryLayer: true,
//   });
//   if (dMap.viewer) {
//     dMap.viewer.scene.terrainProvider = new Cesium.EllipsoidTerrainProvider({});
//     // 也可以是Nginx代理的
//     dMap.viewer.scene.setTerrain(
//       new Cesium.Terrain(Cesium.CesiumTerrainProvider.fromUrl('http://data.mars3d.cn/terrain'))
//     );
//     dMap.changeImageryLayers('gd_3', 'https://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}');
//     dMap.viewer.scene.verticalExaggeration = 10;
//   }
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

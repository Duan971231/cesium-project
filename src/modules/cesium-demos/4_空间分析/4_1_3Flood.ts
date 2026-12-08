import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 4-1-3 淹没分析 · component/Four/Cesium4_1_3Water.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, true)
    scope.check()
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(98.71707797694049, 27.677299704639537, 50000),
    })
    const positions = Cesium.Cartesian3.fromDegreesArray([
      98.676842346815, 27.571578111198868, 98.86252156624968, 27.77444519911974, 98.76756234288729,
      27.800244194152533, 98.57088699052892, 27.72492584876768, 98.676842346815, 27.571578111198868,
    ])
    const start = performance.now()
    scope.addEntity({
      polygon: {
        hierarchy: positions,
        height: 0,
        extrudedHeight: new Cesium.CallbackProperty(
          () => Math.min(3000, (performance.now() - start) * 0.2),
          false,
        ),
        material: Cesium.Color.fromBytes(64, 157, 253, 100),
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
//
// import SubmergenceAnalysis from '../../typescript/SubmergenceAnalysis';
//
// let dMap: dCesiumMap | undefined;
// onMounted(() => {
//   dMap = new dCesiumMap('custom1-1-1Container', {
//     initImageryLayer: true,
//   });
//   if (dMap.viewer) {
//     const viewer = dMap.viewer;
//     viewer.scene.globe.depthTestAgainstTerrain = true;
//
//     // 也可以是Nginx代理的
//     dMap.viewer.scene.setTerrain(
//       new Cesium.Terrain(
//         Cesium.CesiumTerrainProvider.fromUrl('http://data.mars3d.cn/terrain', {
//           requestWaterMask: true, // 请求水掩膜以实现水体效果
//           requestVertexNormals: true, // 请求法线以实现光照效果
//         })
//       )
//     );
//     dMap.changeImageryLayers('gd_3', 'https://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}');
//
//     dMap.viewer.camera.setView({
//       destination: Cesium.Cartesian3.fromDegrees(98.71707797694049, 27.677299704639537, 50000.0),
//     });
//     viewer.entities.removeAll(); //删除所有
//
//     // let waterHeight = 1000;
//     // let targertWaterHeight = 3600;
//
//     // var startTime = Cesium.JulianDate.now();
//
//     // viewer.entities.add({
//     //   name: '最简单的贴地面',
//     //   polygon: {
//     //     extrudedHeight: new Cesium.CallbackProperty(function () {
//     //       console.log(startTime);
//     //       console.log(Cesium.JulianDate.now());
//     //       // 要按流速速度的话，加时间判断即可
//     //       waterHeight += 2;
//     //       if (waterHeight > targertWaterHeight) {
//     //         waterHeight = targertWaterHeight;
//     //       }
//     //       return waterHeight;
//     //     }, false),
//     //     hierarchy: Cesium.Cartesian3.fromDegreesArray([
//     //       98.676842346815, 27.571578111198868, 98.86252156624968, 27.77444519911974, 98.76756234288729,
//     //       27.800244194152533, 98.57088699052892, 27.72492584876768, 98.676842346815, 27.571578111198868,
//     //     ]),
//     //     material: Cesium.Color.fromBytes(64, 157, 253, 150),
//     //     perPositionHeight: true,
//     //   },
//     // });
//
//     const aaa = new SubmergenceAnalysis({
//       viewer: viewer,
//       targetHeight: parseFloat('3000'),
//       startHeight: parseFloat('0'),
//       adapCoordi: [
//         98.676842346815, 27.571578111198868, 98.86252156624968, 27.77444519911974, 98.76756234288729,
//         27.800244194152533, 98.57088699052892, 27.72492584876768, 98.676842346815, 27.571578111198868,
//       ],
//       speed: Number('200'),
//       changetype: 'up',
//       speedCallback: function (h: any) {
//         console.log('h', h);
//         // document.getElementById('dq').value = h;
//       },
//     });
//     aaa.start();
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

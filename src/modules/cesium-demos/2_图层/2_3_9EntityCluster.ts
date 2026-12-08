import * as Cesium from 'cesium'

import { createPointCluster } from '@/modules/vector/createPointCluster'

import { demoScope } from '../common/demoScope'

/** 2-3-9 聚合 · 原文件 component/Two/Cesium2_3_9EntityCluster.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const features = Array.from({ length: 1000 }, () => ({
      type: 'Feature',
      properties: { value: Math.floor(Math.random() * 10000000) },
      geometry: { type: 'Point', coordinates: [110 + Math.random() * 7, 25 + Math.random() * 15] },
    }))
    const data = await Cesium.GeoJsonDataSource.load({ type: 'FeatureCollection', features })
    for (const entity of data.entities.values) {
      if (entity.billboard)
        entity.billboard.image = new Cesium.ConstantProperty(
          import.meta.env.BASE_URL + 'demos/marker6.png',
        )
    }
    scope.check()
    await viewer.dataSources.add(data)
    scope.own(() => {
      if (!viewer.isDestroyed()) viewer.dataSources.remove(data, true)
    })
    scope.check()
    const grouping = createPointCluster(viewer.scene, data.clustering, {
      pixelRange: 120,
      levels: [
        { count: 200, size: 36, color: Cesium.Color.fromCssColorString('#e6a23ccc') },
        { count: 100, size: 34, color: Cesium.Color.fromCssColorString('#f56c6ccc') },
        { count: 50, size: 32, color: Cesium.Color.fromCssColorString('#67c23acc') },
        { count: 1, size: 30, color: Cesium.Color.fromCssColorString('#1c86d1cc') },
      ],
    })
    scope.own(() => grouping.destroy())
    viewer.camera.setView({ destination: Cesium.Rectangle.fromDegrees(106, 24, 121, 41) })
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
// import { PointCluster } from '../../typescript/pointCluster';
//
// let dMap: dCesiumMap | undefined;
// let renderInterval: ReturnType<typeof setInterval> | undefined;
// onMounted(() => {
//   dMap = new dCesiumMap('custom1-1-1Container', {
//     initImageryLayer: true,
//   });
//   if (!dMap.viewer) return;
//   const viewer: Cesium.Viewer = dMap.viewer;
//   // viewer.scene.camera.percentageChanged = 0.05;
//
//   console.log('viewer', viewer);
//   // 也可以是Nginx代理的
//   function randomPointsWithinBbox(xmin: number, xmax: number, ymin: number, ymax: number, num: number, type: string) {
//     if (type && type == 'geojson') {
//       let points: any = {
//         type: 'FeatureCollection',
//         features: [],
//       };
//       for (let i = 0; i < num; i++) {
//         let point: any = {
//           type: 'Feature',
//           properties: {
//             value: parseInt(Math.random() * 10000000 + ''),
//           },
//           geometry: {
//             type: 'Point',
//             coordinates: [Math.random() * (xmax - xmin) + xmin, Math.random() * (ymax - ymin) + ymin],
//           },
//         };
//         points.features.push(point);
//       }
//       return points;
//     } else {
//       let points: any[] = [];
//       for (let i = 0; i < num; i++) {
//         let point: any = {
//           x: Math.random() * (xmax - xmin) + xmin,
//           y: Math.random() * (ymax - ymin) + ymin,
//         };
//         points.push(point);
//       }
//       return points;
//     }
//   }
//   let results = randomPointsWithinBbox(110, 117, 25, 40, 1000, 'geojson');
//   console.log('results', results);
//   new PointCluster({
//     viewer: viewer,
//     dataOrUrl: results,
//     pixelRange: 120,
//     colorArr: [
//       {
//         num: 1,
//         size: 30,
//         color: '#1c86d1cc',
//       },
//       {
//         num: 50,
//         size: 32,
//         color: '#67c23acc',
//       },
//       {
//         num: 100,
//         size: 34,
//         color: '#f56c6ccc',
//       },
//       {
//         num: 200,
//         size: 36,
//         color: '#e6a23ccc',
//       },
//     ],
//     img: '/marker6.png',
//   });
//   renderInterval = setInterval(() => {
//     viewer.scene.requestRender();
//   }, 100);
// });
//
// onUnmounted(() => {
//   if (renderInterval) clearInterval(renderInterval);
//   dMap = undefined;
// });
//
// onBeforeUnmount(() => {
//   if (dMap) {
//     dMap.destroy();
//     dMap = undefined;
//   }
// });

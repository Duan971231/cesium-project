import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-1-3 wmts服务 · 原文件 component/Two/Cesium2_1_3.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const key = import.meta.env['VITE_TIANDITU_TOKEN']
    if (!key) throw new Error('天地图 WMTS 需要 VITE_TIANDITU_TOKEN，请配置后重启开发服务。')
    const provider = new Cesium.WebMapTileServiceImageryProvider({
      url: 'https://t{s}.tianditu.gov.cn/ter_w/wmts?tk=' + encodeURIComponent(key),
      layer: 'ter',
      style: 'default',
      format: 'tiles',
      tileMatrixSetID: 'w',
      subdomains: ['0', '1', '2', '3', '4', '5', '6', '7'],
      maximumLevel: 14,
    })
    const layer = viewer.imageryLayers.addImageryProvider(provider)
    scope.own(() => {
      if (!viewer.isDestroyed()) viewer.imageryLayers.remove(layer)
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
//   dMap = new dCesiumMap('custom1-1-1Container', {});
//   // 可以通过 WebMapTileServiceImageryProvider 加载 WMTS 服务。
//   dMap.viewer?.imageryLayers.addImageryProvider(
//     new Cesium.WebMapTileServiceImageryProvider({
//       url: 'http://t0.tianditu.gov.cn/ter_w/wmts?tk=YOUR_TOKEN',
//       layer: 'ter',
//       style: 'default',
//       format: 'tiles',
//       tileMatrixSetID: 'w',
//       subdomains: ['0', '1', '2', '3', '4', '5', '6', '7'],
//     })
//   );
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

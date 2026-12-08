import * as Cesium from 'cesium'

import { createAnimatedBillboard } from '@/modules/media/createAnimatedBillboard'
import { decodeGifFrames } from '@/modules/media/decodeGifFrames'

import { demoScope } from '../common/demoScope'

/** 2-3-8 gif · 原文件 component/Two/Cesium2_3_8gif.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    // 使用项目已有解码器，避免每帧生成 PNG 字符串。底图和地形由场景图层控制。
    const response = await fetch(import.meta.env.BASE_URL + 'demos/tf.gif', {
      signal: signal ?? null,
    })
    if (!response.ok) throw new Error('GIF 加载失败 ' + response.status)
    const frames = await decodeGifFrames(await response.arrayBuffer(), signal)
    scope.check()
    const position = Cesium.Cartesian3.fromDegrees(119.166493, 27.9060534)
    const layer = createAnimatedBillboard(viewer.scene, position, frames)
    scope.own(() => layer.destroy())
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(119.166493, 27.9060534, 220000),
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
// import SuperGif from '../../typescript/gif';
//
// let dMap: dCesiumMap | undefined;
// onMounted(() => {
//   dMap = new dCesiumMap('custom1-1-1Container', {
//     initImageryLayer: true,
//   });
//   if (!dMap.viewer) return;
//   const viewer: Cesium.Viewer = dMap.viewer;
//   console.log('viewer', viewer);
//
//   dMap.viewer.scene.terrainProvider = new Cesium.EllipsoidTerrainProvider({});
//   // 也可以是Nginx代理的
//   dMap.viewer.scene.setTerrain(
//     new Cesium.Terrain(Cesium.CesiumTerrainProvider.fromUrl('http://data.mars3d.cn/terrain'))
//   );
//   dMap.changeImageryLayers('gd_3', 'https://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}');
//   //   viewer.scene.debugShowFramesPerSecond = true;
//   //   viewer.scene.requestRenderMode = true; // 关闭按需加载
//   viewer.scene.requestRenderMode = false; //
//
//   let div = document.createElement('div');
//   let img = document.createElement('img');
//   div.appendChild(img);
//   img.src = '/tf.gif';
//   img.onload = () => {
//     const rub = new SuperGif({ gif: img });
//     rub.load(() => {
//       console.log(rub.get_canvas().toDataURL('image/png'));
//       viewer.entities.add({
//         position: Cesium.Cartesian3.fromDegrees(119.166493, 27.9060534),
//         billboard: {
//           image: new Cesium.CallbackProperty(() => {
//             return rub.get_canvas().toDataURL('image/png');
//           }, false),
//           scale: 0.3,
//           // scaleByDistance: new Cesium.NearFarScalar(10, 1.2, 50, 1.2),
//           // distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 600000),
//           // verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
//           // disableDepthTestDistance: 1000000
//         },
//       });
//       //   rub.play();
//     });
//   };
//   img.onerror = (err: any) => {
//     console.log('err', err);
//   };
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

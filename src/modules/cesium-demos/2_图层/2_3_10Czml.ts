import * as Cesium from 'cesium'

import { demoScope, preserveClock } from '../common/demoScope'

/** 2-3-10 CZML · 原文件 component/Two/Cesium2_3_10CZML.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    scope.own(preserveClock(viewer))
    const data = await Cesium.CzmlDataSource.load(import.meta.env.BASE_URL + 'demos/wx.czml')
    scope.check()
    await viewer.dataSources.add(data)
    scope.own(() => {
      if (!viewer.isDestroyed()) viewer.dataSources.remove(data, true)
    })
    scope.check()
    if (data.clock) {
      const clock = data.clock.getValue()
      Object.assign(viewer.clock, {
        startTime: clock.startTime,
        stopTime: clock.stopTime,
        currentTime: clock.currentTime,
        clockRange: clock.clockRange,
        clockStep: clock.clockStep,
        multiplier: clock.multiplier,
      })
    }
    viewer.clock.shouldAnimate = true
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
//     sceneMode: Cesium.SceneMode.SCENE3D, // 初始场景模式
//     mapMode2D: undefined, // 2D地图下的默认行为
//   });
//   if (!dMap.viewer) return;
//   const viewer: Cesium.Viewer = dMap.viewer;
//   console.log('viewer', viewer);
//
//   let czmldata = Cesium.CzmlDataSource.load('/wx.czml');
//   viewer.dataSources.add(czmldata);
//   viewer.clock.shouldAnimate = true;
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

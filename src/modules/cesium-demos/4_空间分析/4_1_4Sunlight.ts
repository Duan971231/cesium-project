import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope, preserveClock } from '../common/demoScope'

/** 4-1-4 日照分析 · component/Four/Cesium4_1_4Sublight.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()
    const tiles = await Cesium.Cesium3DTileset.fromUrl(
      import.meta.env.BASE_URL + 'demos/tiles/tileset.json',
    )
    try {
      scope.check()
      scope.primitives().add(tiles)
    } catch (error) {
      tiles.destroy()
      throw error
    }
    viewer.camera.viewBoundingSphere(tiles.boundingSphere)
    viewer.camera.lookAtTransform(Cesium.Matrix4.IDENTITY)
    scope.own(preserveClock(viewer))
    const lighting = viewer.scene.globe.enableLighting,
      shadows = viewer.shadows
    scope.own(() => {
      if (!viewer.isDestroyed()) {
        viewer.shadows = shadows
        viewer.scene.globe.enableLighting = lighting
      }
    })
    viewer.shadows = true
    viewer.scene.globe.enableLighting = true
    const clock = viewer.clock
    clock.startTime = Cesium.JulianDate.fromIso8601('2024-06-21T08:00:00+08:00')
    clock.stopTime = Cesium.JulianDate.fromIso8601('2024-06-21T18:00:00+08:00')
    clock.currentTime = clock.startTime.clone()
    clock.clockRange = Cesium.ClockRange.LOOP_STOP
    clock.clockStep = Cesium.ClockStep.SYSTEM_CLOCK_MULTIPLIER
    clock.multiplier = 500
    clock.shouldAnimate = true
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
// class sunlight {
//   viewer: Cesium.Viewer;
//   config: any;
//   constructor(viewer: Cesium.Viewer, config: any) {
//     this.viewer = viewer;
//     this.config = config;
//     this.analysis();
//   }
//
//   analysis() {
//     let stopTime = null;
//     let viewer = this.viewer;
//     let config = this.config;
//
//     let e = config.day;
//     let t = new Date(e);
//     let i = config.startTime;
//     let a = config.stopTime;
//     let r = new Date(new Date(t).setHours(Number(i)));
//     let o = new Date(new Date(t).setHours(Number(a)));
//     if (!config.play) {
//       stopTime = viewer.clock.currentTime;
//       viewer.clock.shouldAnimate = false;
//     } else {
//       viewer.scene.globe.enableLighting = true;
//       viewer.shadows = true;
//       viewer.clock.startTime = Cesium.JulianDate.fromDate(r);
//       viewer.clock.stopTime = Cesium.JulianDate.fromDate(o);
//       viewer.clock.clockRange = config.clockRange;
//       viewer.clock.clockStep = config.clockStep;
//       viewer.clock.multiplier = config.multiplier;
//       if (((viewer.clock.shouldAnimate = true), stopTime)) {
//         viewer.clock.currentTime = stopTime;
//       } else {
//         viewer.clock.currentTime = Cesium.JulianDate.fromDate(r);
//       }
//     }
//   }
// }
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
//   // 深度监测
//   viewer.scene.globe.depthTestAgainstTerrain = true;
//
//   const tileset = Cesium.Cesium3DTileset.fromUrl('/tiles/tileset.json', {});
//   tileset
//     .then((res: any) => {
//       viewer.scene.primitives.add(res);
//       viewer.zoomTo(res);
//     })
//     .catch((error: any) => {
//       console.log(error);
//     });
//
//   new sunlight(viewer, {
//     play: true,
//     multiplier: 500,
//     day: '2024-06-21',
//     startTime: 8,
//     stopTime: 18,
//     clockRange: Cesium.ClockRange.LOOP_STOP,
//     clockStep: Cesium.ClockStep.SYSTEM_CLOCK_MULTIPLIER,
//   });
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

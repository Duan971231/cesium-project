import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 4-1-5 通视分析 · component/Four/Cesium4_1_5toushi.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, true)
    scope.check()
    // 目的地带方向
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(98.685331, 27.780325, 7318.6),
      orientation: {
        heading: Cesium.Math.toRadians(73),
        pitch: Cesium.Math.toRadians(-52.2),
        roll: 0.0,
      },
    })

    const start = Cesium.Cartesian3.fromDegrees(98.71707797694049, 27.777299704639535, 2800.0)
    // let start = Cesium.Cartesian3.fromDegrees(98.71707797694049, 27.777299704639535, 3500.0);
    const end = Cesium.Cartesian3.fromDegrees(98.71707797694049, 27.807299704639536, 3500.0)

    scope.addEntity({
      name: '观测点',
      position: start,
      point: {
        pixelSize: 5,
        color: Cesium.Color.RED,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
      },
      label: {
        text: '观测点',
        font: '14pt monospace',
        outlineWidth: 2,
      },
    })

    scope.addEntity({
      name: '目的点',
      position: end,
      point: {
        pixelSize: 5,
        color: Cesium.Color.RED,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
      },
      label: {
        text: '目的点',
        font: '14pt monospace',
        outlineWidth: 2,
      },
    })

    const line = Array.from({ length: 201 }, (_, i) =>
      Cesium.Cartesian3.lerp(start, end, i / 200, new Cesium.Cartesian3()),
    )
    const samples = await Cesium.sampleTerrainMostDetailed(
      viewer.terrainProvider,
      line.map((p) => Cesium.Cartographic.fromCartesian(p)),
    )
    scope.check()
    if (samples.some((p) => !Number.isFinite(p.height))) throw new Error('通视路径缺少地形高程')
    const hit = samples.findIndex(
      (p, i) => p.height > Cesium.Cartographic.fromCartesian(line[i]!).height,
    )
    function segment(a: Cesium.Cartesian3, b: Cesium.Cartesian3, color: Cesium.Color) {
      if (!a.equals(b))
        scope.addEntity({
          polyline: {
            positions: [a, b],
            width: 4,
            arcType: Cesium.ArcType.NONE,
            material: color,
            depthFailMaterial: color.withAlpha(0.5),
          },
        })
    }
    segment(start, hit < 0 ? end : line[hit]!, Cesium.Color.GREEN)
    if (hit >= 0) segment(line[hit]!, end, Cesium.Color.RED)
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
// function load(start: Cesium.Cartesian3, end: Cesium.Cartesian3, viewer: Cesium.Viewer) {
//   var center = sightline(start, end, viewer);
//   console.log('障碍点坐标-------------------------' + center);
//   if (center.x == 0 && center.y == 0 && center.z == 0) {
//     alert('可视');
//     viewer.entities.add({
//       polyline: {
//         positions: [start, end],
//         width: 3,
//         material: Cesium.Color.GREEN,
//         clampToGround: false,
//       },
//     });
//   } else {
//     alert('不可视');
//     viewer.entities.add({
//       polyline: {
//         positions: [start, center],
//         width: 3,
//         material: Cesium.Color.GREEN,
//         clampToGround: false,
//       },
//     });
//     viewer.entities.add({
//       polyline: {
//         positions: [center, end],
//         width: 3,
//         material: Cesium.Color.RED,
//         clampToGround: false,
//       },
//     });
//   }
// }
//
// function sightline(startWorldPoint: Cesium.Cartesian3, endWorldPoint: Cesium.Cartesian3, viewer: Cesium.Viewer) {
//   var barrierPoint = Cesium.Cartesian3.ZERO;
//   var startPoint = convertCartesian3ToCartesian2(viewer, startWorldPoint);
//   var endPoint = convertCartesian3ToCartesian2(viewer, endWorldPoint);
//   var worldLength = calculateSpatialDistance(startWorldPoint, endWorldPoint);
//   var windowLength = calculateWindowDistance(startPoint!, endPoint!);
//   var worldInterval = worldLength / 100.0;
//   var windowInterval = windowLength / 100.0;
//   for (var i = 1; i < 100; i++) {
//     var tempWindowPoint = findWindowPositionByPixelInterval(startPoint!, endPoint!, windowInterval * i);
//     var tempPoint = findCartesian3ByDistance(startWorldPoint, endWorldPoint, worldInterval * i);
//     var surfacePoint = pickCartesian(viewer, tempWindowPoint);
//     var tempRad = Cesium.Cartographic.fromCartesian(tempPoint);
//     var surfaceRad = Cesium.Cartographic.fromCartesian(surfacePoint.cartesian);
//     if (surfaceRad.height > tempRad.height) {
//       barrierPoint = tempPoint;
//       break;
//     }
//   }
//   return barrierPoint;
// }
//
// function convertCartesian3ToCartesian2(viewer: Cesium.Viewer, position: Cesium.Cartesian3) {
//   return Cesium.SceneTransforms.worldToWindowCoordinates(viewer.scene, position);
// }
// function calculateSpatialDistance(startPoint: Cesium.Cartesian3, endPoint: Cesium.Cartesian3) {
//   return Math.sqrt(
//     Math.pow(endPoint.x - startPoint.x, 2) +
//       Math.pow(endPoint.y - startPoint.y, 2) +
//       Math.pow(endPoint.z - startPoint.z, 2)
//   );
// }
// function calculateWindowDistance(startPoint: Cesium.Cartesian2, endPoint: Cesium.Cartesian2) {
//   return Math.sqrt(Math.pow(endPoint.y - startPoint.y, 2) + Math.pow(endPoint.x - startPoint.x, 2));
// }
// function findWindowPositionByPixelInterval(
//   startPosition: Cesium.Cartesian2,
//   endPosition: Cesium.Cartesian2,
//   interval: any
// ) {
//   var result = new Cesium.Cartesian2(0, 0);
//   var length = Math.sqrt(Math.pow(endPosition.x - startPosition.x, 2) + Math.pow(endPosition.y - startPosition.y, 2));
//   if (length < interval) {
//     return result;
//   } else {
//     var x = (interval / length) * (endPosition.x - startPosition.x) + startPosition.x;
//     var y = (interval / length) * (endPosition.y - startPosition.y) + startPosition.y;
//     result.x = x;
//     result.y = y;
//   }
//   return result;
// }
// function findCartesian3ByDistance(startPosition: Cesium.Cartesian3, endPosition: Cesium.Cartesian3, interval: any) {
//   var result = new Cesium.Cartesian3(0, 0, 0);
//   var length = Math.sqrt(
//     Math.pow(endPosition.z - startPosition.z, 2) +
//       Math.pow(endPosition.x - startPosition.x, 2) +
//       Math.pow(endPosition.y - startPosition.y, 2)
//   );
//   if (length < interval) {
//     return result;
//   } else {
//     var x = (interval / length) * (endPosition.x - startPosition.x) + startPosition.x;
//     var y = (interval / length) * (endPosition.y - startPosition.y) + startPosition.y;
//     var z = (interval / length) * (endPosition.z - startPosition.z) + startPosition.z;
//     result.x = x;
//     result.y = y;
//     result.z = z;
//   }
//   return result;
// }
// function pickCartesian(viewer: Cesium.Viewer, windowPosition: Cesium.Cartesian2) {
//   //根据窗口坐标，从场景的深度缓冲区中拾取相应的位置，返回笛卡尔坐标。
//   var cartesianModel = viewer.scene.pickPosition(windowPosition);
//   //场景相机向指定的鼠标位置（屏幕坐标）发射射线
//   var ray: any = viewer.camera.getPickRay(windowPosition);
//   //获取射线与三维球相交的点（即该鼠标位置对应的三维球坐标点，因为模型不属于球面的物体，所以无法捕捉模型表面）
//   var cartesianTerrain = viewer.scene.globe.pick(ray, viewer.scene);
//   // var result = new PickResult();
//   var result: any = {};
//   if (typeof cartesianModel !== 'undefined' && typeof cartesianTerrain !== 'undefined') {
//     result.cartesian = cartesianModel || cartesianTerrain;
//     result.CartesianModel = cartesianModel;
//     result.cartesianTerrain = cartesianTerrain;
//     result.windowCoordinates = windowPosition.clone();
//     //坐标不一致，证明是模型，采用绝对高度。否则是地形，用贴地模式。
//     result.altitudeMode =
//       cartesianModel.z.toFixed(0) !== cartesianTerrain.z.toFixed(0)
//         ? Cesium.HeightReference.NONE
//         : Cesium.HeightReference.CLAMP_TO_GROUND;
//   }
//   return result;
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
//   viewer.scene.globe.depthTestAgainstTerrain = true;
//
//   dMap.viewer.scene.setTerrain(
//     new Cesium.Terrain(Cesium.CesiumTerrainProvider.fromUrl('http://data.mars3d.cn/terrain'))
//   );
//   dMap.changeImageryLayers('gd_3', 'https://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}');
//   // 目的地带方向
//   viewer.camera.setView({
//     destination: Cesium.Cartesian3.fromDegrees(98.685331, 27.780325, 7318.6),
//     orientation: {
//       heading: Cesium.Math.toRadians(73),
//       pitch: Cesium.Math.toRadians(-52.2),
//       roll: 0.0,
//     },
//   });
//
//   let start = Cesium.Cartesian3.fromDegrees(98.71707797694049, 27.777299704639535, 2800.0);
//   // let start = Cesium.Cartesian3.fromDegrees(98.71707797694049, 27.777299704639535, 3500.0);
//   let end = Cesium.Cartesian3.fromDegrees(98.71707797694049, 27.807299704639536, 3500.0);
//
//   viewer.entities.add({
//     name: '观测点',
//     position: start,
//     point: {
//       pixelSize: 5,
//       color: Cesium.Color.RED,
//       outlineColor: Cesium.Color.WHITE,
//       outlineWidth: 2,
//     },
//     label: {
//       text: '观测点',
//       font: '14pt monospace',
//       outlineWidth: 2,
//     },
//   });
//
//   viewer.entities.add({
//     name: '目的点',
//     position: end,
//     point: {
//       pixelSize: 5,
//       color: Cesium.Color.RED,
//       outlineColor: Cesium.Color.WHITE,
//       outlineWidth: 2,
//     },
//     label: {
//       text: '目的点',
//       font: '14pt monospace',
//       outlineWidth: 2,
//     },
//   });
//
//   setTimeout(() => {
//     load(start, end, viewer);
//   }, 2000);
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

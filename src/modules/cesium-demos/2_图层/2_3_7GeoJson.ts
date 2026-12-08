import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-3-7 geojson · 原文件 component/Two/Cesium2_3_7geojson.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const data = await Cesium.GeoJsonDataSource.load(
      import.meta.env.BASE_URL + 'demos/geojson/geojson_mian.json',
      { clampToGround: true, fill: Cesium.Color.PINK.withAlpha(0.6) },
    )
    for (const entity of data.entities.values) {
      if (!entity.polygon) continue
      const attributes = entity.properties?.getValue(viewer.clock.currentTime)
      const count = Number(attributes?.nums ?? attributes?._nums ?? 0)
      entity.polygon.extrudedHeight = new Cesium.ConstantProperty(
        Number.isFinite(count) ? count * 100 : 0,
      )
      entity.polygon.outline = new Cesium.ConstantProperty(true)
      entity.polygon.outlineColor = new Cesium.ConstantProperty(Cesium.Color.BLUE.withAlpha(0.9))
    }
    scope.check()
    await viewer.dataSources.add(data)
    scope.own(() => {
      if (!viewer.isDestroyed()) viewer.dataSources.remove(data, true)
    })
    scope.check()
    await viewer.zoomTo(data)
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
//   if (!dMap.viewer) return;
//
//   const promise = Cesium.GeoJsonDataSource.load('/geojson/geojson_mian.json', {
//     clampToGround: true, //贴地, 默认false
//     fill: Cesium.Color.PINK.withAlpha(0.6),
//     // stroke: Cesium.Color.BLACK, // 折线颜色
//     // strokeWidth: 3, // 折现宽度
//   });
//   dMap.viewer.dataSources.add(promise);
//   promise.then((data: Cesium.GeoJsonDataSource) => {
//     var entities = data.entities.values;
//     for (var o = 0; o < entities.length; o++) {
//       var r = entities[o];
//       if (r.polygon) {
//         r.polygon.extrudedHeight = (Number(r.properties?._nums._value) * 100) as any; // 拉伸高度
//         r.polygon.outlineColor = Cesium.Color.BLUE.withAlpha(0.9) as any; //只有自身有高度才会显示边
//       }
//     }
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

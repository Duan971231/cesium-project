import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-1-2 自定义层级 · 原文件 component/Two/Cesium2_1_2.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const urls: Record<string, string> = {
      gd_1: 'https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
      gd_3: 'https://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
      tdt_1:
        'https://t4.tianditu.gov.cn/vec_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=vec&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=TOKEN',
      tdt_2:
        'https://t4.tianditu.gov.cn/ter_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ter&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=TOKEN',
      tdt_3:
        'https://t4.tianditu.gov.cn/ibo_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ibo&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=TOKEN',
      local: 'http://127.0.0.1/cesium-map/{z}/{y}/{x}.jpg',
    }
    let selected = 'gd_3'
    let layer: Cesium.ImageryLayer | undefined
    function change(value: string) {
      scope.check()
      let url = urls[value]
      if (!url) throw new Error('未知影像图层')
      if (url.includes('TOKEN')) {
        const key = import.meta.env['VITE_TIANDITU_TOKEN']
        if (!key) throw new Error('请配置 VITE_TIANDITU_TOKEN 后重启开发服务')
        url = url.replace('TOKEN', encodeURIComponent(key))
      }
      const next = viewer.imageryLayers.addImageryProvider(
        new Cesium.UrlTemplateImageryProvider({ url }),
      )
      if (layer) viewer.imageryLayers.remove(layer)
      layer = next
      selected = value
      viewer.scene.requestRender()
    }
    scope.own(() => {
      if (layer && !viewer.isDestroyed()) viewer.imageryLayers.remove(layer)
    })
    change(selected)
    // 视图模式沿用场景图层中的 2D、2.5D、3D 切换，避免重复维护模式状态。
    const controls = [
      {
        type: 'select' as const,
        label: '影像图层',
        value: () => selected,
        change,
        options: [
          { value: 'gd_1', label: '高德地图' },
          { value: 'gd_3', label: '地形图' },
          { value: 'tdt_1', label: '天地图矢量图' },
          { value: 'tdt_2', label: '天地图地形晕渲' },
          { value: 'tdt_3', label: '全球国界' },
          { value: 'local', label: '本地地图(nginx代理)' },
        ],
      },
    ]
    viewer.scene.requestRender()
    return { cancel: scope.cancel, controls }
  } catch (error) {
    scope.cancel()
    throw error
  }
}

// 原 Vue 脚本参考（保留原参数、注释和演示写法，密钥已移除）。
// import * as Cesium from 'cesium';
// import { onBeforeUnmount, onMounted, onUnmounted, ref, watch } from 'vue';
//
// import { dCesiumMap } from '@/views/Cesium/map/CesiumMap';
//
// const props = ref({
//   value: 'id',
//   label: 'label',
//   options: 'options',
//   disabled: 'disabled',
// });
//
// const dxSelectValue = ref('2.5D');
// const dxOptions = ref([
//   { id: '2.5D', label: '2.5D', sceneMode: Cesium.SceneMode.COLUMBUS_VIEW },
//   { id: '2D', label: '2D', sceneMode: Cesium.SceneMode.SCENE2D },
//   { id: '3D', label: '3D', sceneMode: Cesium.SceneMode.SCENE3D },
// ]);
//
// const mapOptions: any = {
//   gd_1: 'http://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
//   gd_3: 'https://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
//   tdt_1:
//     'http://t4.tianditu.gov.cn/vec_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=vec&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=YOUR_TOKEN',
//   tdt_2:
//     'http://t4.tianditu.gov.cn/ter_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ter&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=YOUR_TOKEN',
//   tdt_3:
//     'http://t4.tianditu.gov.cn/ibo_w/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ibo&STYLE=default&TILEMATRIXSET=w&FORMAT=tiles&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&tk=YOUR_TOKEN',
//   local: 'http://127.0.0.1/cesium-map/{z}/{y}/{x}.jpg',
// };
//
// const selectValue = ref('');
// const options = ref([
//   { id: 'gd_1', label: '高德地图' },
//   { id: 'gd_3', label: '地形图' },
//   { id: 'tdt_1', label: '天地图矢量图' },
//   { id: 'tdt_2', label: '天地图地形晕渲' },
//   { id: 'tdt_3', label: '全球国界' },
//   { id: 'local', label: '本地地图(nginx代理)' },
// ]);
//
// /** 修改瓦片图层 */
// const changeMapImageLayer = (val: string) => {
//   if (dMap && val && mapOptions[val]) {
//     dMap.changeImageryLayers(val, mapOptions[val]);
//   }
// };
//
// const changeSceneMode = (val: string) => {
//   if (dMap && dMap.viewer && val) {
//     const item = dxOptions.value.find((e: any) => e.id == val);
//     if (item) {
//       dMap.viewer.scene.mode = item.sceneMode;
//     }
//   }
// };
//
// let dMap: dCesiumMap | undefined;
// onMounted(() => {
//   dMap = new dCesiumMap('custom1-1-2Container', {
//     initImageryLayer: false,
//   });
//   // 可以通过 WebMapTileServiceImageryProvider 加载 WMTS 服务。
//   //   dMap.viewer?.imageryLayers.addImageryProvider(
//   //     new Cesium.WebMapTileServiceImageryProvider({
//   //       url: 'http://t0.tianditu.gov.cn/cia_w/wmts?tk=YOUR_TOKEN',
//   //       layer: 'cia',
//   //       style: 'default',
//   //       format: 'tiles',
//   //       tileMatrixSetID: 'w',
//   //     })
//   //   );
//   selectValue.value = 'gd_3';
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
//
// watch(selectValue, (val: string) => {
//   if (val) {
//     changeMapImageLayer(val);
//   }
// });
//
// watch(dxSelectValue, (val: string) => {
//   if (val) {
//     changeSceneMode(val);
//   }
// });

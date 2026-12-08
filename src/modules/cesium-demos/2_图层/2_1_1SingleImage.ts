import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-1-1 单张图片 · 原文件 component/Two/Cesium2_1_1.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    //   var imageryProvider = new Cesium.SingleTileImageryProvider({
    //     url: '/images/world_b.jpg',
    //     tileWidth: 10,
    //     tileHeight: 10,
    //   });
    //   let options = {
    //     alpha: 0.9,
    //     hue: 0.3,
    //     saturation: 0.3,
    //     gamma: 0.3,
    //   };
    //   var imageryLayer = new Cesium.ImageryLayer(imageryProvider, options);
    //   viewer.imageryLayers.add(imageryLayer);
    //   imageryLayer.alpha = 0.5;

    // 加载单张图片。fromUrl 读取实际尺寸，原示例手动指定 tileWidth 和 tileHeight 为 10。
    const provider = await Cesium.SingleTileImageryProvider.fromUrl(
      import.meta.env.BASE_URL + 'demos/images/world_b.jpg',
    )
    scope.check()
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

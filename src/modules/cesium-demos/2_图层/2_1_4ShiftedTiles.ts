import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-1-4 翻转图层 · 原文件 component/Two/Cesium2_1_4.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    // 原 convertImageryLayer 在 CustomImageryProvider.requestImage 中重算 X。
    // 将 0–360 经度转换为 -180–180，横向平移半个世界，保留瓦片请求调度。
    const provider = new Cesium.UrlTemplateImageryProvider({
      url: 'https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={shiftX}&y={y}&z={z}',
      minimumLevel: 1,
      maximumLevel: 12,
      customTags: {
        shiftX: (
          _provider: Cesium.UrlTemplateImageryProvider,
          x: number,
          _y: number,
          level: number,
        ) => {
          const count = 2 ** level
          return String((x + count / 2) % count)
        },
      },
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

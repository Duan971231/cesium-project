# 底图与影像

基础篇 · CesiumJS 1.144.0

影像是贴在地表的像素。`ImageryProvider` 决定去哪取图，`ImageryLayer` 决定取回后如何显示。先自己做一张不依赖地图服务器的图。

## 画一张带边界的单图

```js
async function addPatch() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('无法创建绘图上下文')
  ctx.fillStyle = '#41bbba'
  ctx.fillRect(0, 0, 256, 256)
  const area = Cesium.Rectangle.fromDegrees(115, 25, 125, 35)
  const provider = await Cesium.SingleTileImageryProvider.fromUrl(canvas.toDataURL(), {
    rectangle: area,
  })
  if (viewer.isDestroyed()) return
  const layer = viewer.imageryLayers.addImageryProvider(provider)
  layer.alpha = 0.65
  viewer.camera.setView({ destination: area })
}
addPatch().catch(console.error)
```

金点周围出现一块青色区域。范围按西、南、东、北给出。颜色会受地球底色与透明度影响。将 alpha 改成 0，验证图层仍在集合中但图片看不见。

## 换成瓦片

一张大图会把视野外的区域一起下载。瓦片服务按层级和行列提供小图。先读[瓦片编号](./matrix)，再选择 [UrlTemplateImageryProvider](/api/UrlTemplateImageryProvider) 或 WMTS。仅换服务地址而忽略投影、矩阵编号或授权，常会导致空白图层。

---

官方 API · [SingleTileImageryProvider](https://cesium.com/learn/cesiumjs/ref-doc/SingleTileImageryProvider.html) · [ImageryLayerCollection](https://cesium.com/learn/cesiumjs/ref-doc/ImageryLayerCollection.html) · [ImageryLayer](https://cesium.com/learn/cesiumjs/ref-doc/ImageryLayer.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

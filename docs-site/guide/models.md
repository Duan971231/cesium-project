# 模型与城市瓦片

进阶篇 · CesiumJS 1.144.0

先判断资源是独立物体还是分层场景。一台设备通常用 [GLB](./gltf)，一个分区加载的城市常以 [3D Tiles](./tiles) 交付。

## 放置一个本地模型

准备自有的 building.glb，与第一课 HTML 放在同一目录并通过 HTTP 提供。模型应使用已知的尺寸和局部原点。

```js
const tree = viewer.entities.add({
  position: Cesium.Cartesian3.fromDegrees(120, 30, 10),
  model: { uri: './building.glb', scale: 1, minimumPixelSize: 64 },
})
viewer
  .zoomTo(tree)
  .then((ok) => console.log('定位成功', ok))
  .catch(console.error)
```

`scale` 乘在原始尺寸上。`minimumPixelSize` 可以让远处目标保持可辨识，做尺度比较时应恢复为 0。

## 加载分层场景

查看 [Cesium3DTileset.fromUrl](/api/Cesium3DTileset)。加载清单后把集合加入 scene.primitives。瓦片集通常已有地理变换，先定位检查，再决定是否校正位置。不要直接覆盖原来的变换矩阵。

## 先定位问题再改参数

检查主文件和外部纹理是否都返回正确数据，再在锚点加一个圆点。如果点可见而模型不可见，检查尺寸、轴向和相机裁剪范围。

---

官方 API · [ModelGraphics](https://cesium.com/learn/cesiumjs/ref-doc/ModelGraphics.html) · [Cesium3DTileset](https://cesium.com/learn/cesiumjs/ref-doc/Cesium3DTileset.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

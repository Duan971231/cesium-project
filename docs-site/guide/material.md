# 材质与纹理

高级篇 · CesiumJS 1.144.0

材质回答表面每个位置呈现什么颜色。纯色不需要图案坐标，条纹或图片则会根据表面位置变化。光照、透明度和深度测试还会影响最终画面。

## 比较纯色和条纹

```js
const bounds = Cesium.Rectangle.fromDegrees(119, 29, 121, 31)
const stripes = new Cesium.StripeMaterialProperty({
  evenColor: Cesium.Color.NAVY,
  oddColor: Cesium.Color.CYAN,
  repeat: 6,
  orientation: Cesium.StripeOrientation.VERTICAL,
})
viewer.entities.add({ rectangle: { coordinates: bounds, material: stripes } })
viewer.camera.setView({ destination: bounds })
```

把 repeat 改为 12，比较相同范围内条纹的疏密。再把 material 换成 `Cesium.Color.CYAN.withAlpha(0.5)`。若希望颜色随时间变化，可对颜色属性使用 CallbackProperty。

## 三种接口

Entity 图形通常接收 MaterialProperty，负责在给定时刻提供材质参数。Primitive 的 Appearance 决定需要哪些顶点信息，并可接收 Material。着色器使用纹理坐标在图片上采样；缺少相应顶点信息的几何无法自动得到正确贴图。

---

官方 API · [StripeMaterialProperty](https://cesium.com/learn/cesiumjs/ref-doc/StripeMaterialProperty.html) · [Material](https://cesium.com/learn/cesiumjs/ref-doc/Material.html) · [MaterialProperty](https://cesium.com/learn/cesiumjs/ref-doc/MaterialProperty.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

# 点、线、面与文字

基础篇 · CesiumJS 1.144.0

点用一个位置，线用有序顶点，面要有边界。把下面的片段放入[第一课](./start)的脚本，给金点周围画出一条路线和一块区域。

```js
const vertices = Cesium.Cartesian3.fromDegreesArray([119, 29, 121, 29, 120, 31])
const site = viewer.entities.add({
  id: 'site',
  position: Cesium.Cartesian3.fromDegrees(120, 30),
  label: {
    text: '观测站',
    font: '18px sans-serif',
    pixelOffset: new Cesium.Cartesian2(0, -24),
  },
})
viewer.entities.add({
  polyline: { positions: vertices, width: 4, material: Cesium.Color.CYAN },
  polygon: { hierarchy: vertices, material: Cesium.Color.ORANGE.withAlpha(0.4) },
})
viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(120, 30, 500000) })
```

## 观察最后一条边

橙色三角形自动闭合，青色线只有两段。要补第三段，把线的 positions 改成 `[...vertices, vertices[0]]`。不要把重复点写回共用数组，面也在用它。

## 区分实体和图形

[Entity](/api/Entity) 持有 id、位置和多个图形。`site.show = false` 隐藏这个实体；`viewer.entities.remove(site)` 将其从集合中移除。同一个集合内的 id 必须唯一。

下次要查大小、描边、材质和贴地选项，可直接跳转到[点](/api/PointGraphics)、[线](/api/PolylineGraphics)、[面](/api/PolygonGraphics)和[文字](/api/LabelGraphics)。

---

官方 API · [Entity](https://cesium.com/learn/cesiumjs/ref-doc/Entity.html) · [PointGraphics](https://cesium.com/learn/cesiumjs/ref-doc/PointGraphics.html) · [PolylineGraphics](https://cesium.com/learn/cesiumjs/ref-doc/PolylineGraphics.html) · [PolygonGraphics](https://cesium.com/learn/cesiumjs/ref-doc/PolygonGraphics.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

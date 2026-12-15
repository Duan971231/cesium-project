# Geometry 与 Appearance

高级篇 · CesiumJS 1.144.0

Entity 适合描述“这是什么”。需要把一批固定几何按同一种外观组织时，可以直接使用 [Primitive](/api/Primitive)。

## 构造一个平面矩形

```js
const bounds = Cesium.Rectangle.fromDegrees(119, 29, 121, 31)
const instance = new Cesium.GeometryInstance({
  id: 'demo-rect',
  geometry: new Cesium.RectangleGeometry({
    rectangle: bounds,
    height: 100,
    vertexFormat: Cesium.PerInstanceColorAppearance.FLAT_VERTEX_FORMAT,
  }),
  attributes: {
    color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.CYAN),
  },
})
const object = viewer.scene.primitives.add(
  new Cesium.Primitive({
    geometryInstances: instance,
    appearance: new Cesium.PerInstanceColorAppearance({ flat: true, translucent: false }),
  }),
)
viewer.camera.setView({ destination: bounds })
```

## 看懂四个层次

- Geometry 决定几何形状和顶点属性。
- GeometryInstance 保存实例的 id、变换和颜色。
- Appearance 描述着色和渲染状态。flat 为真时不计算光照，顶点格式与之匹配。
- Primitive 将这些内容提交给场景。默认异步创建，刚加入时可能尚未准备完成。

把实例复制为两份，修改第二份的范围、颜色和 id，再传入数组。用[拾取](./events)读 `hit.id`。若经常改变顶点，先比较重建成本与 Entity 的维护成本。

---

官方 API · [Primitive](https://cesium.com/learn/cesiumjs/ref-doc/Primitive.html) · [GeometryInstance](https://cesium.com/learn/cesiumjs/ref-doc/GeometryInstance.html) · [RectangleGeometry](https://cesium.com/learn/cesiumjs/ref-doc/RectangleGeometry.html) · [PerInstanceColorAppearance](https://cesium.com/learn/cesiumjs/ref-doc/PerInstanceColorAppearance.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

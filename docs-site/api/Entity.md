# Entity

实体与图形 · CesiumJS 1.144.0

`new Cesium.Entity(options?)` 描述一个可识别的对象。通常直接用 `viewer.entities.add(options)`，返回已加入集合的 Entity。一个实体能同时带有点、文字等多种图形。

## 构造选项

下表按 CesiumJS 1.144.0 整理。— 表示没有固定默认值或未提供该项。

| 参数                     | 类型                                                                    | 必填 | 默认值或省略行为                    | 作用                 |
| ------------------------ | ----------------------------------------------------------------------- | ---- | ----------------------------------- | -------------------- |
| `id`                     | `string`                                                                | 否   | 自动生成                            | 集合内唯一标识       |
| `name`                   | `string`                                                                | 否   | —                                   | 可读名称，允许重复   |
| `availability`           | `TimeIntervalCollection`                                                | 否   | 全时段                              | 有效时间范围         |
| `show`                   | `boolean`                                                               | 否   | `true`                              | 实体总开关           |
| `trackingReferenceFrame` | `TrackingReferenceFrame`                                                | 否   | `TrackingReferenceFrame.AUTODETECT` | 跟随时使用的参考系   |
| `description`            | `Property \| string`                                                    | 否   | —                                   | 信息框描述           |
| `position`               | `PositionProperty \| Cartesian3 \| CallbackPositionProperty`            | 否   | —                                   | 点、图标或模型的位置 |
| `orientation`            | `Property \| Quaternion`                                                | 否   | 局部东、北、天方向                  | 旋转姿态             |
| `viewFrom`               | `Property \| Cartesian3`                                                | 否   | —                                   | 跟随时的观察偏移     |
| `parent`                 | `Entity`                                                                | 否   | —                                   | 父实体               |
| `billboard`              | `BillboardGraphics \| BillboardGraphics.ConstructorOptions`             | 否   | —                                   | 图片标记             |
| `box`                    | `BoxGraphics \| BoxGraphics.ConstructorOptions`                         | 否   | —                                   | 长方体               |
| `corridor`               | `CorridorGraphics \| CorridorGraphics.ConstructorOptions`               | 否   | —                                   | 走廊                 |
| `cylinder`               | `CylinderGraphics \| CylinderGraphics.ConstructorOptions`               | 否   | —                                   | 柱体                 |
| `ellipse`                | `EllipseGraphics \| EllipseGraphics.ConstructorOptions`                 | 否   | —                                   | 椭圆                 |
| `ellipsoid`              | `EllipsoidGraphics \| EllipsoidGraphics.ConstructorOptions`             | 否   | —                                   | 椭球                 |
| `label`                  | `LabelGraphics \| LabelGraphics.ConstructorOptions`                     | 否   | —                                   | 文字                 |
| `model`                  | `ModelGraphics \| ModelGraphics.ConstructorOptions`                     | 否   | —                                   | 模型                 |
| `tileset`                | `Cesium3DTilesetGraphics \| Cesium3DTilesetGraphics.ConstructorOptions` | 否   | —                                   | 瓦片集               |
| `path`                   | `PathGraphics \| PathGraphics.ConstructorOptions`                       | 否   | —                                   | 时间轨迹             |
| `plane`                  | `PlaneGraphics \| PlaneGraphics.ConstructorOptions`                     | 否   | —                                   | 平面                 |
| `point`                  | `PointGraphics \| PointGraphics.ConstructorOptions`                     | 否   | —                                   | 圆点                 |
| `polygon`                | `PolygonGraphics \| PolygonGraphics.ConstructorOptions`                 | 否   | —                                   | 多边形               |
| `polyline`               | `PolylineGraphics \| PolylineGraphics.ConstructorOptions`               | 否   | —                                   | 折线                 |
| `properties`             | `PropertyBag \| Object<string,*>`                                       | 否   | —                                   | 附加业务属性         |
| `polylineVolume`         | `PolylineVolumeGraphics \| PolylineVolumeGraphics.ConstructorOptions`   | 否   | —                                   | 截面沿线扫掠         |
| `rectangle`              | `RectangleGraphics \| RectangleGraphics.ConstructorOptions`             | 否   | —                                   | 矩形                 |
| `wall`                   | `WallGraphics \| WallGraphics.ConstructorOptions`                       | 否   | —                                   | 墙面                 |

## 查找、修改、释放

```js
const group = viewer.entities
const pin = group.add({
  id: 'A',
  position: Cesium.Cartesian3.fromDegrees(121, 30),
  point: { pixelSize: 12 },
  properties: { count: 3 },
})
console.log(group.getById('A') === pin)
console.log(pin.properties.getValue(viewer.clock.currentTime))
pin.show = false
console.log(group.removeById('A'))
```

`getById` 找不到时返回 undefined。重复 add 同一 id 会报错。`removeById` 返回是否成功移除。`show` 为 true 仍可能受父级、集合、时间区间或图形自身显隐影响。用 `definitionChanged` 监听定义改变，用 `isAvailable(time)` 检查给定时刻。

---

官方 API · [Entity](https://cesium.com/learn/cesiumjs/ref-doc/Entity.html) · [EntityCollection](https://cesium.com/learn/cesiumjs/ref-doc/EntityCollection.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

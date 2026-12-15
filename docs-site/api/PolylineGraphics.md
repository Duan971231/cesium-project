# PolylineGraphics

实体与图形 · CesiumJS 1.144.0

`new Cesium.PolylineGraphics(options?)` 描述折线的显示方式。添加到 [Entity](./Entity) 时也可直接传选项对象，由实体创建图形属性。

## 构造选项

下表按 CesiumJS 1.144.0 整理。— 表示没有固定默认值或未提供该项。图形列出的是显示时的缺省效果，未设置的属性本身可能仍是 undefined。Property 表示可随时间取值的属性。

| 参数                       | 类型                                   | 必填 | 默认值或省略行为                 | 作用                 |
| -------------------------- | -------------------------------------- | ---- | -------------------------------- | -------------------- |
| `show`                     | `Property \| boolean`                  | 否   | `true`                           | 显示                 |
| `positions`                | `Property \| Cartesian3[]`             | 否   | —                                | 有序顶点             |
| `width`                    | `Property \| number`                   | 否   | `1.0`                            | 线宽，像素           |
| `granularity`              | `Property \| number`                   | 否   | `Cesium.Math.RADIANS_PER_DEGREE` | 插值角间隔，弧度     |
| `material`                 | `MaterialProperty \| Color`            | 否   | `Color.WHITE`                    | 线材质               |
| `depthFailMaterial`        | `MaterialProperty \| Color`            | 否   | —                                | 深度检测失败时的材质 |
| `arcType`                  | `Property \| ArcType`                  | 否   | `ArcType.GEODESIC`               | 曲线类型             |
| `clampToGround`            | `Property \| boolean`                  | 否   | `false`                          | 贴地                 |
| `shadows`                  | `Property \| ShadowMode`               | 否   | `ShadowMode.DISABLED`            | 阴影                 |
| `distanceDisplayCondition` | `Property \| DistanceDisplayCondition` | 否   | —                                | 可见距离             |
| `classificationType`       | `Property \| ClassificationType`       | 否   | `ClassificationType.BOTH`        | 贴地分类目标         |
| `zIndex`                   | `Property \| number`                   | 否   | `0`                              | 贴地排序             |

## 最小示例

在[第一课](/guide/start)的脚本中加入以下代码。至少两个不同位置。ArcType.NONE 直接连空间直线，跨越大范围可能穿入地球。GEODESIC 按椭球测地线插值，贴合实际地形还需 clampToGround。

```js
const item = viewer.entities.add({
  polyline: { positions: Cesium.Cartesian3.fromDegreesArray([118, 29, 122, 31]), width: 4 },
})
```

## 读取和修改

`item.polyline.show?.getValue(viewer.clock.currentTime)` 读取显式设置的显示属性。初次读取可能为 undefined，渲染仍使用默认值。要隐藏该图形，可给 `item.polyline.show` 赋 `new Cesium.ConstantProperty(false)`。同一实体的其他图形不受影响。

---

官方 API · [PolylineGraphics](https://cesium.com/learn/cesiumjs/ref-doc/PolylineGraphics.html) · [Entity](https://cesium.com/learn/cesiumjs/ref-doc/Entity.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

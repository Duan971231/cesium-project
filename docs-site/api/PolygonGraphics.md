# PolygonGraphics

实体与图形 · CesiumJS 1.144.0

`new Cesium.PolygonGraphics(options?)` 描述多边形的显示方式。添加到 [Entity](./Entity) 时也可直接传选项对象，由实体创建图形属性。

## 构造选项

下表按 CesiumJS 1.144.0 整理。— 表示没有固定默认值或未提供该项。图形列出的是显示时的缺省效果，未设置的属性本身可能仍是 undefined。Property 表示可随时间取值的属性。

| 参数                       | 类型                                           | 必填 | 默认值或省略行为                 | 作用                 |
| -------------------------- | ---------------------------------------------- | ---- | -------------------------------- | -------------------- |
| `show`                     | `Property \| boolean`                          | 否   | `true`                           | 显示                 |
| `hierarchy`                | `Property \| PolygonHierarchy \| Cartesian3[]` | 否   | —                                | 外环与内洞           |
| `height`                   | `Property \| number`                           | 否   | `0`                              | 统一高度，米         |
| `heightReference`          | `Property \| HeightReference`                  | 否   | `HeightReference.NONE`           | 高度参照             |
| `extrudedHeight`           | `Property \| number`                           | 否   | —                                | 挤出另一端的高度，米 |
| `extrudedHeightReference`  | `Property \| HeightReference`                  | 否   | `HeightReference.NONE`           | 挤出端高度参照       |
| `stRotation`               | `Property \| number`                           | 否   | `0.0`                            | 纹理旋转，弧度       |
| `granularity`              | `Property \| number`                           | 否   | `Cesium.Math.RADIANS_PER_DEGREE` | 插值角间隔           |
| `fill`                     | `Property \| boolean`                          | 否   | `true`                           | 填充                 |
| `material`                 | `MaterialProperty \| Color`                    | 否   | `Color.WHITE`                    | 表面材质             |
| `outline`                  | `Property \| boolean`                          | 否   | `false`                          | 边界线开关           |
| `outlineColor`             | `Property \| Color`                            | 否   | `Color.BLACK`                    | 边界颜色             |
| `outlineWidth`             | `Property \| number`                           | 否   | `1.0`                            | 线宽，平台可能限制   |
| `perPositionHeight`        | `Property \| boolean`                          | 否   | `false`                          | 逐顶点高度           |
| `closeTop`                 | `boolean \| boolean`                           | 否   | `true`                           | 封闭挤出顶面         |
| `closeBottom`              | `boolean \| boolean`                           | 否   | `true`                           | 封闭挤出底面         |
| `arcType`                  | `Property \| ArcType`                          | 否   | `ArcType.GEODESIC`               | 边的曲线类型         |
| `shadows`                  | `Property \| ShadowMode`                       | 否   | `ShadowMode.DISABLED`            | 阴影                 |
| `distanceDisplayCondition` | `Property \| DistanceDisplayCondition`         | 否   | —                                | 可见距离             |
| `classificationType`       | `Property \| ClassificationType`               | 否   | `ClassificationType.BOTH`        | 贴地分类目标         |
| `zIndex`                   | `ConstantProperty \| number`                   | 否   | `0`                              | 贴地排序             |
| `textureCoordinates`       | `Property \| PolygonHierarchy`                 | 否   | —                                | 纹理坐标层级         |

## 最小示例

在[第一课](/guide/start)的脚本中加入以下代码。至少三个不共线顶点。遇到中空区域，用 PolygonHierarchy 的 holes 表示。使用逐顶点高度时不要再设置统一 height。挤出端高度和厚度是不同概念。

```js
const item = viewer.entities.add({
  polygon: {
    hierarchy: Cesium.Cartesian3.fromDegreesArray([119, 29, 121, 29, 120, 31]),
    material: Cesium.Color.CYAN,
  },
})
```

## 读取和修改

`item.polygon.show?.getValue(viewer.clock.currentTime)` 读取显式设置的显示属性。初次读取可能为 undefined，渲染仍使用默认值。要隐藏该图形，可给 `item.polygon.show` 赋 `new Cesium.ConstantProperty(false)`。同一实体的其他图形不受影响。

---

官方 API · [PolygonGraphics](https://cesium.com/learn/cesiumjs/ref-doc/PolygonGraphics.html) · [Entity](https://cesium.com/learn/cesiumjs/ref-doc/Entity.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

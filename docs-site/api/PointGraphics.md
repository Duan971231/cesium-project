# PointGraphics

实体与图形 · CesiumJS 1.144.0

`new Cesium.PointGraphics(options?)` 描述屏幕圆点的显示方式。添加到 [Entity](./Entity) 时也可直接传选项对象，由实体创建图形属性。

## 构造选项

下表按 CesiumJS 1.144.0 整理。— 表示没有固定默认值或未提供该项。图形列出的是显示时的缺省效果，未设置的属性本身可能仍是 undefined。Property 表示可随时间取值的属性。

| 参数                       | 类型                                   | 必填 | 默认值或省略行为       | 作用               |
| -------------------------- | -------------------------------------- | ---- | ---------------------- | ------------------ |
| `show`                     | `Property \| boolean`                  | 否   | `true`                 | 显示               |
| `pixelSize`                | `Property \| number`                   | 否   | `1`                    | 直径，像素         |
| `heightReference`          | `Property \| HeightReference`          | 否   | `HeightReference.NONE` | 高度参照           |
| `color`                    | `Property \| Color`                    | 否   | `Color.WHITE`          | 填充色             |
| `outlineColor`             | `Property \| Color`                    | 否   | `Color.BLACK`          | 描边颜色           |
| `outlineWidth`             | `Property \| number`                   | 否   | `0`                    | 描边宽度，像素     |
| `scaleByDistance`          | `Property \| NearFarScalar`            | 否   | —                      | 距离缩放           |
| `translucencyByDistance`   | `Property \| NearFarScalar`            | 否   | —                      | 距离透明度         |
| `distanceDisplayCondition` | `Property \| DistanceDisplayCondition` | 否   | —                      | 可见距离区间       |
| `disableDepthTestDistance` | `Property \| number`                   | 否   | —                      | 关闭深度检测的距离 |
| `splitDirection`           | `Property \| SplitDirection`           | 否   | —                      | 分屏方向           |

## 最小示例

在[第一课](/guide/start)的脚本中加入以下代码。只设 outlineColor 不会自动出现描边。拉远后点太大时，用 scaleByDistance 配置近远端比例。

```js
const item = viewer.entities.add({
  position: Cesium.Cartesian3.fromDegrees(120, 30, 100),
  point: { pixelSize: 16, color: Cesium.Color.GOLD, outlineWidth: 2 },
})
```

## 读取和修改

`item.point.show?.getValue(viewer.clock.currentTime)` 读取显式设置的显示属性。初次读取可能为 undefined，渲染仍使用默认值。要隐藏该图形，可给 `item.point.show` 赋 `new Cesium.ConstantProperty(false)`。同一实体的其他图形不受影响。

---

官方 API · [PointGraphics](https://cesium.com/learn/cesiumjs/ref-doc/PointGraphics.html) · [Entity](https://cesium.com/learn/cesiumjs/ref-doc/Entity.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

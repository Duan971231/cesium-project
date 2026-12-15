# LabelGraphics

实体与图形 · CesiumJS 1.144.0

`new Cesium.LabelGraphics(options?)` 描述文字标注的显示方式。添加到 [Entity](./Entity) 时也可直接传选项对象，由实体创建图形属性。

## 构造选项

下表按 CesiumJS 1.144.0 整理。— 表示没有固定默认值或未提供该项。图形列出的是显示时的缺省效果，未设置的属性本身可能仍是 undefined。Property 表示可随时间取值的属性。

| 参数                         | 类型                                   | 必填 | 默认值或省略行为                      | 作用               |
| ---------------------------- | -------------------------------------- | ---- | ------------------------------------- | ------------------ |
| `show`                       | `Property \| boolean`                  | 否   | `true`                                | 显示               |
| `text`                       | `Property \| string`                   | 否   | —                                     | 文本内容           |
| `font`                       | `Property \| string`                   | 否   | `'30px sans-serif'`                   | CSS 字体           |
| `style`                      | `Property \| LabelStyle`               | 否   | `LabelStyle.FILL`                     | 填充或描边方式     |
| `scale`                      | `Property \| number`                   | 否   | `1.0`                                 | 缩放倍数           |
| `showBackground`             | `Property \| boolean`                  | 否   | `false`                               | 背景开关           |
| `backgroundColor`            | `Property \| Color`                    | 否   | `new Color(0.165, 0.165, 0.165, 0.8)` | 背景色             |
| `backgroundPadding`          | `Property \| Cartesian2`               | 否   | `new Cartesian2(7, 5)`                | 水平与垂直内边距   |
| `pixelOffset`                | `Property \| Cartesian2`               | 否   | `Cartesian2.ZERO`                     | 屏幕偏移，像素     |
| `eyeOffset`                  | `Property \| Cartesian3`               | 否   | `Cartesian3.ZERO`                     | 观察空间偏移，米   |
| `horizontalOrigin`           | `Property \| HorizontalOrigin`         | 否   | `HorizontalOrigin.CENTER`             | 水平锚点           |
| `verticalOrigin`             | `Property \| VerticalOrigin`           | 否   | `VerticalOrigin.CENTER`               | 垂直锚点           |
| `heightReference`            | `Property \| HeightReference`          | 否   | `HeightReference.NONE`                | 高度参照           |
| `fillColor`                  | `Property \| Color`                    | 否   | `Color.WHITE`                         | 文字色             |
| `outlineColor`               | `Property \| Color`                    | 否   | `Color.BLACK`                         | 描边色             |
| `outlineWidth`               | `Property \| number`                   | 否   | `1.0`                                 | 描边宽度           |
| `translucencyByDistance`     | `Property \| NearFarScalar`            | 否   | —                                     | 距离透明度         |
| `pixelOffsetScaleByDistance` | `Property \| NearFarScalar`            | 否   | —                                     | 偏移随距离缩放     |
| `scaleByDistance`            | `Property \| NearFarScalar`            | 否   | —                                     | 距离缩放           |
| `distanceDisplayCondition`   | `Property \| DistanceDisplayCondition` | 否   | —                                     | 可见距离           |
| `disableDepthTestDistance`   | `Property \| number`                   | 否   | —                                     | 关闭深度检测的距离 |

## 最小示例

在[第一课](/guide/start)的脚本中加入以下代码。pixelOffset 的 y 为负时向屏幕上方移动。要画文字轮廓，同时设置 LabelStyle.FILL_AND_OUTLINE 和 outlineWidth。

```js
const item = viewer.entities.add({
  position: Cesium.Cartesian3.fromDegrees(120, 30, 100),
  label: { text: 'A 站', showBackground: true, pixelOffset: new Cesium.Cartesian2(0, -25) },
})
```

## 读取和修改

`item.label.show?.getValue(viewer.clock.currentTime)` 读取显式设置的显示属性。初次读取可能为 undefined，渲染仍使用默认值。要隐藏该图形，可给 `item.label.show` 赋 `new Cesium.ConstantProperty(false)`。同一实体的其他图形不受影响。

---

官方 API · [LabelGraphics](https://cesium.com/learn/cesiumjs/ref-doc/LabelGraphics.html) · [Entity](https://cesium.com/learn/cesiumjs/ref-doc/Entity.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

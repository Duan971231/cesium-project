# BillboardGraphics

实体与图形 · CesiumJS 1.144.0

`new Cesium.BillboardGraphics(options?)` 描述朝向相机的图片的显示方式。添加到 [Entity](./Entity) 时也可直接传选项对象，由实体创建图形属性。

## 构造选项

下表按 CesiumJS 1.144.0 整理。— 表示没有固定默认值或未提供该项。图形列出的是显示时的缺省效果，未设置的属性本身可能仍是 undefined。Property 表示可随时间取值的属性。

| 参数                         | 类型                                                          | 必填 | 默认值或省略行为          | 作用               |
| ---------------------------- | ------------------------------------------------------------- | ---- | ------------------------- | ------------------ |
| `show`                       | `Property \| boolean`                                         | 否   | `true`                    | 显示               |
| `image`                      | `Property \| string \| HTMLImageElement \| HTMLCanvasElement` | 否   | —                         | 图片资源           |
| `scale`                      | `Property \| number`                                          | 否   | `1.0`                     | 缩放倍数           |
| `pixelOffset`                | `Property \| Cartesian2`                                      | 否   | `Cartesian2.ZERO`         | 屏幕偏移           |
| `eyeOffset`                  | `Property \| Cartesian3`                                      | 否   | `Cartesian3.ZERO`         | 观察空间偏移       |
| `horizontalOrigin`           | `Property \| HorizontalOrigin`                                | 否   | `HorizontalOrigin.CENTER` | 水平锚点           |
| `verticalOrigin`             | `Property \| VerticalOrigin`                                  | 否   | `VerticalOrigin.CENTER`   | 垂直锚点           |
| `heightReference`            | `Property \| HeightReference`                                 | 否   | `HeightReference.NONE`    | 高度参照           |
| `color`                      | `Property \| Color`                                           | 否   | `Color.WHITE`             | 颜色乘数           |
| `rotation`                   | `Property \| number`                                          | 否   | `0`                       | 旋转角，弧度       |
| `alignedAxis`                | `Property \| Cartesian3`                                      | 否   | `Cartesian3.ZERO`         | 对齐轴             |
| `sizeInMeters`               | `Property \| boolean`                                         | 否   | —                         | 按米计算尺寸       |
| `width`                      | `Property \| number`                                          | 否   | —                         | 宽度               |
| `height`                     | `Property \| number`                                          | 否   | —                         | 高度               |
| `scaleByDistance`            | `Property \| NearFarScalar`                                   | 否   | —                         | 距离缩放           |
| `translucencyByDistance`     | `Property \| NearFarScalar`                                   | 否   | —                         | 距离透明度         |
| `pixelOffsetScaleByDistance` | `Property \| NearFarScalar`                                   | 否   | —                         | 偏移缩放           |
| `imageSubRegion`             | `Property \| BoundingRectangle`                               | 否   | —                         | 图片裁切范围       |
| `distanceDisplayCondition`   | `Property \| DistanceDisplayCondition`                        | 否   | —                         | 可见距离           |
| `disableDepthTestDistance`   | `Property \| number`                                          | 否   | —                         | 关闭深度检测的距离 |
| `splitDirection`             | `Property \| SplitDirection`                                  | 否   | —                         | 分屏方向           |

## 最小示例

在[第一课](/guide/start)的脚本中加入以下代码。将底部锚点对准定位点。只改变 scale 可以保留图片宽高比。图片来源为外部 URL 时需检查跨域响应。

```js
const item = viewer.entities.add({
  position: Cesium.Cartesian3.fromDegrees(120, 30, 100),
  billboard: {
    image: new Cesium.PinBuilder().fromColor(Cesium.Color.TEAL, 48),
    verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
  },
})
```

## 读取和修改

`item.billboard.show?.getValue(viewer.clock.currentTime)` 读取显式设置的显示属性。初次读取可能为 undefined，渲染仍使用默认值。要隐藏该图形，可给 `item.billboard.show` 赋 `new Cesium.ConstantProperty(false)`。同一实体的其他图形不受影响。

---

官方 API · [BillboardGraphics](https://cesium.com/learn/cesiumjs/ref-doc/BillboardGraphics.html) · [Entity](https://cesium.com/learn/cesiumjs/ref-doc/Entity.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

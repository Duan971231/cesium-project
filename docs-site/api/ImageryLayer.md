# ImageryLayer

图层与数据 · CesiumJS 1.144.0

`new Cesium.ImageryLayer(imageryProvider, options?)`

第一个参数是已就绪的影像提供者。图层显示瓦片编号。把 alpha 改为 0 会使其完全透明。临时隐藏用 show，移除并销毁用 viewer.imageryLayers.remove(layer, true)。

## 构造选项

下表按 CesiumJS 1.144.0 整理。— 表示没有固定默认值或未提供该项。

| 参数                    | 类型                         | 必填 | 默认值或省略行为                    | 作用           |
| ----------------------- | ---------------------------- | ---- | ----------------------------------- | -------------- |
| `rectangle`             | `Rectangle`                  | 否   | `imageryProvider.rectangle`         | 裁切范围       |
| `alpha`                 | `number\|Function`           | 否   | `1.0`                               | 整体透明度     |
| `nightAlpha`            | `number\|Function`           | 否   | `1.0`                               | 夜侧透明度     |
| `dayAlpha`              | `number\|Function`           | 否   | `1.0`                               | 日侧透明度     |
| `brightness`            | `number\|Function`           | 否   | `1.0`                               | 亮度           |
| `contrast`              | `number\|Function`           | 否   | `1.0`                               | 对比度         |
| `hue`                   | `number\|Function`           | 否   | `0.0`                               | 色相偏移，弧度 |
| `saturation`            | `number\|Function`           | 否   | `1.0`                               | 饱和度         |
| `gamma`                 | `number\|Function`           | 否   | `1.0`                               | 伽马           |
| `splitDirection`        | `SplitDirection\|Function`   | 否   | `SplitDirection.NONE`               | 分屏方向       |
| `minificationFilter`    | `TextureMinificationFilter`  | 否   | `TextureMinificationFilter.LINEAR`  | 缩小过滤       |
| `magnificationFilter`   | `TextureMagnificationFilter` | 否   | `TextureMagnificationFilter.LINEAR` | 放大过滤       |
| `show`                  | `boolean`                    | 否   | `true`                              | 显示           |
| `maximumAnisotropy`     | `number`                     | 否   | `maximum supported`                 | 各向异性上限   |
| `minimumTerrainLevel`   | `number`                     | 否   | —                                   | 最小地形层级   |
| `maximumTerrainLevel`   | `number`                     | 否   | —                                   | 最大地形层级   |
| `cutoutRectangle`       | `Rectangle`                  | 否   | —                                   | 挖空区域       |
| `colorToAlpha`          | `Color`                      | 否   | —                                   | 转为透明的颜色 |
| `colorToAlphaThreshold` | `number`                     | 否   | `0.004`                             | 转透明阈值     |

## 使用示例

在[第一课](/guide/start)的脚本中运行。

```js
const provider = new Cesium.TileCoordinatesImageryProvider()
const layer = viewer.imageryLayers.addImageryProvider(provider)
layer.alpha = 0.8
layer.saturation = 0
```

---

官方 API · [ImageryLayer](https://cesium.com/learn/cesiumjs/ref-doc/ImageryLayer.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

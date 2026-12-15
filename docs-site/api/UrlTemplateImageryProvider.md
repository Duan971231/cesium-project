# UrlTemplateImageryProvider

图层与数据 · CesiumJS 1.144.0

`new Cesium.UrlTemplateImageryProvider(options)`

需自备对应层级的[瓦片文件](/guide/matrix)。x 为列、y 为行、z 为层级。若行从南向北递增可使用 {reverseY}。设置 minimumLevel 过大可能导致初始化时请求过多瓦片。

## 构造选项

下表按 CesiumJS 1.144.0 整理。— 表示没有固定默认值或未提供该项。

| 参数                    | 类型                     | 必填 | 默认值或省略行为          | 作用           |
| ----------------------- | ------------------------ | ---- | ------------------------- | -------------- |
| `url`                   | `Resource\|string`       | 是   | —                         | 瓦片 URL 模板  |
| `pickFeaturesUrl`       | `Resource\|string`       | 否   | —                         | 要素查询模板   |
| `urlSchemeZeroPadding`  | `object`                 | 否   | —                         | 编号补零规则   |
| `subdomains`            | `string\|string[]`       | 否   | `'abc'`                   | 子域集合       |
| `credit`                | `Credit\|string`         | 否   | `''`                      | 数据署名       |
| `minimumLevel`          | `number`                 | 否   | `0`                       | 最小层级       |
| `maximumLevel`          | `number`                 | 否   | —                         | 最大层级       |
| `rectangle`             | `Rectangle`              | 否   | 实现使用切片方案的范围    | 地理范围       |
| `tilingScheme`          | `TilingScheme`           | 否   | `WebMercatorTilingScheme` | 切片方案       |
| `ellipsoid`             | `Ellipsoid`              | 否   | —                         | 椭球           |
| `tileWidth`             | `number`                 | 否   | `256`                     | 瓦片宽，像素   |
| `tileHeight`            | `number`                 | 否   | `256`                     | 瓦片高，像素   |
| `hasAlphaChannel`       | `boolean`                | 否   | `true`                    | 是否含透明通道 |
| `getFeatureInfoFormats` | `GetFeatureInfoFormat[]` | 否   | —                         | 查询响应格式   |
| `enablePickFeatures`    | `boolean`                | 否   | `true`                    | 开启要素查询   |
| `tileDiscardPolicy`     | `TileDiscardPolicy`      | 否   | —                         | 无效瓦片判定   |
| `customTags`            | `object`                 | 否   | —                         | 自定义占位符   |

## 使用示例

在[第一课](/guide/start)的脚本中运行。

```js
const provider = new Cesium.UrlTemplateImageryProvider({
  url: './tiles/{z}/{x}/{y}.png',
  maximumLevel: 12,
})
viewer.imageryLayers.addImageryProvider(provider)
```

---

官方 API · [UrlTemplateImageryProvider](https://cesium.com/learn/cesiumjs/ref-doc/UrlTemplateImageryProvider.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

# GeoJsonDataSource

图层与数据 · CesiumJS 1.144.0

`await Cesium.GeoJsonDataSource.load(data, options?)`

首参必填，接受对象、URL 或 Resource。返回 Promise，结果为数据源。表中样式是未更改类静态默认值时的初值，文件中显式样式也可能影响结果。已有实例调用 load 替换数据，process 追加。

## 加载选项

下表按 CesiumJS 1.144.0 整理。— 表示没有固定默认值或未提供该项。

| 参数            | 类型                         | 必填 | 默认值或省略行为                            | 作用               |
| --------------- | ---------------------------- | ---- | ------------------------------------------- | ------------------ |
| `sourceUri`     | `string`                     | 否   | —                                           | 解析相对资源的来源 |
| `describe`      | `GeoJsonDataSource.describe` | 否   | `GeoJsonDataSource.defaultDescribeProperty` | 生成实体描述       |
| `markerSize`    | `number`                     | 否   | 48                                          | 标记尺寸，像素     |
| `markerSymbol`  | `string`                     | 否   | 未定义                                      | 标记符号           |
| `markerColor`   | `Color`                      | 否   | Color.ROYALBLUE                             | 标记颜色           |
| `stroke`        | `Color`                      | 否   | Color.YELLOW                                | 描边颜色           |
| `strokeWidth`   | `number`                     | 否   | 2                                           | 线宽，像素         |
| `fill`          | `Color`                      | 否   | RGBA 字节 255, 255, 0, 100                  | 填充颜色           |
| `clampToGround` | `boolean`                    | 否   | false                                       | 贴地               |
| `credit`        | `Credit\|string`             | 否   | —                                           | 数据署名           |

## 使用示例

在[第一课](/guide/start)的脚本中运行。

```js
Cesium.GeoJsonDataSource.load(
  {
    type: 'LineString',
    coordinates: [
      [120, 30],
      [122, 32],
    ],
  },
  { stroke: Cesium.Color.CYAN, strokeWidth: 5 },
)
  .then((data) => viewer.dataSources.add(data))
  .then((data) => viewer.zoomTo(data))
  .catch(console.error)
```

---

官方 API · [GeoJsonDataSource](https://cesium.com/learn/cesiumjs/ref-doc/GeoJsonDataSource.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

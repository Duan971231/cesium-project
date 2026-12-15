# CesiumTerrainProvider

图层与数据 · CesiumJS 1.144.0

`await Cesium.CesiumTerrainProvider.fromUrl(url, options?)`

第一个参数为必填的服务根地址或 Resource，返回 Promise。需自备含 layer.json 和地形瓦片的服务。请求法线或水面掩膜还需要数据端提供这些扩展。加载失败时先检查元数据和瓦片请求。

## 加载选项

下表按 CesiumJS 1.144.0 整理。— 表示没有固定默认值或未提供该项。

| 参数                   | 类型             | 必填 | 默认值或省略行为    | 作用         |
| ---------------------- | ---------------- | ---- | ------------------- | ------------ |
| `requestVertexNormals` | `boolean`        | 否   | `false`             | 请求顶点法线 |
| `requestWaterMask`     | `boolean`        | 否   | `false`             | 请求水面掩膜 |
| `requestMetadata`      | `boolean`        | 否   | `true`              | 请求元数据   |
| `ellipsoid`            | `Ellipsoid`      | 否   | `Ellipsoid.default` | 参考椭球     |
| `credit`               | `Credit\|string` | 否   | —                   | 数据署名     |

## 使用示例

在[第一课](/guide/start)的脚本中运行。

```js
Cesium.CesiumTerrainProvider.fromUrl('./terrain/', { requestVertexNormals: true })
  .then((provider) => {
    if (!viewer.isDestroyed()) viewer.terrainProvider = provider
  })
  .catch(console.error)
```

---

官方 API · [CesiumTerrainProvider](https://cesium.com/learn/cesiumjs/ref-doc/CesiumTerrainProvider.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

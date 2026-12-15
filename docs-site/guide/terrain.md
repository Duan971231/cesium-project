# 地形采样

基础篇 · CesiumJS 1.144.0

影像提供颜色，地形提供表面高度。第一课使用光滑椭球，放大卫星影像也不会凭空出现山峰。

## 加载在线地形

以下片段额外需要 Cesium ion 账号、可读取世界地形的有效访问令牌和网络。将占位值替换为适合浏览器公开使用且限制来源的令牌。离线学习可先看下表。

```js
async function inspectTerrain(token) {
  if (!token || token === '替换令牌') throw new Error('请先配置 ion 令牌')
  Cesium.Ion.defaultAccessToken = token
  const provider = await Cesium.createWorldTerrainAsync()
  if (viewer.isDestroyed()) return
  viewer.terrainProvider = provider
  const samples = [Cesium.Cartographic.fromDegrees(120, 30)]
  const [point] = await Cesium.sampleTerrainMostDetailed(provider, samples, true)
  console.log(Number.isFinite(point.height) ? point.height : '没有高程')
}
inspectTerrain('替换令牌').catch(console.error)
```

## 怎么选采样方法

| 方法                      | 需要什么                           | 注意                       |
| ------------------------- | ---------------------------------- | -------------------------- |
| globe.getHeight           | 当前已加载的地形                   | 同步，可能无结果           |
| sampleTerrain             | 提供者、指定层级、位置数组         | 返回 Promise，写回输入位置 |
| sampleTerrainMostDetailed | 支持可用层级查询的提供者、位置数组 | 同样写回，可能需要多次请求 |

两个异步函数的末尾可传 `rejectOnTileFail`，默认 false。单块请求失败时，高度可能为 undefined。不要把缺值写成 0。换成自己的地形服务时参阅 [CesiumTerrainProvider](/api/CesiumTerrainProvider)。

---

官方 API · [CesiumTerrainProvider](https://cesium.com/learn/cesiumjs/ref-doc/CesiumTerrainProvider.html) · [Globe](https://cesium.com/learn/cesiumjs/ref-doc/Globe.html) · [Terrain](https://cesium.com/learn/cesiumjs/ref-doc/Terrain.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

# Cesium3DTileset

图层与数据 · CesiumJS 1.144.0

`await Cesium.Cesium3DTileset.fromUrl(url, options?)`

首参是必填的清单地址或 Resource。需自备[瓦片集](/guide/tiles)，保留相对目录。Promise 兑现代表可以使用瓦片集，并不意味着所有细节已下载。监听 tileFailed 排查后续资源。下表选录与加载和显示有关的选项。

## 加载选项

下表按 CesiumJS 1.144.0 整理。— 表示没有固定默认值或未提供该项。

| 参数                                | 类型         | 必填 | 默认值或省略行为     | 作用                   |
| ----------------------------------- | ------------ | ---- | -------------------- | ---------------------- |
| `show`                              | `boolean`    | 否   | `true`               | 显示                   |
| `modelMatrix`                       | `Matrix4`    | 否   | `Matrix4.IDENTITY`   | 集合变换矩阵           |
| `modelUpAxis`                       | `Axis`       | 否   | `Axis.Y`             | 向上轴                 |
| `modelForwardAxis`                  | `Axis`       | 否   | `Axis.X`             | 前向轴                 |
| `shadows`                           | `ShadowMode` | 否   | `ShadowMode.ENABLED` | 阴影                   |
| `maximumScreenSpaceError`           | `number`     | 否   | `16`                 | 最大屏幕空间误差，像素 |
| `cacheBytes`                        | `number`     | 否   | `536870912`          | 缓存预算，字节         |
| `maximumCacheOverflowBytes`         | `number`     | 否   | `536870912`          | 允许额外占用的字节     |
| `cullWithChildrenBounds`            | `boolean`    | 否   | `true`               | 用子节点范围裁剪       |
| `cullRequestsWhileMoving`           | `boolean`    | 否   | `true`               | 移动时剔除请求         |
| `cullRequestsWhileMovingMultiplier` | `number`     | 否   | `60.0`               | 移动剔除系数           |
| `preloadWhenHidden`                 | `boolean`    | 否   | `false`              | 隐藏时预加载           |
| `preloadFlightDestinations`         | `boolean`    | 否   | `true`               | 预加载飞行终点         |
| `preferLeaves`                      | `boolean`    | 否   | `false`              | 偏好叶节点             |
| `dynamicScreenSpaceError`           | `boolean`    | 否   | `true`               | 动态屏幕空间误差       |

## 使用示例

在[第一课](/guide/start)的脚本中运行。

```js
Cesium.Cesium3DTileset.fromUrl('./city/tileset.json', { maximumScreenSpaceError: 12 })
  .then((tileset) => {
    if (viewer.isDestroyed()) return tileset.destroy()
    viewer.scene.primitives.add(tileset)
    return viewer.zoomTo(tileset)
  })
  .catch(console.error)
```

---

官方 API · [Cesium3DTileset](https://cesium.com/learn/cesiumjs/ref-doc/Cesium3DTileset.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

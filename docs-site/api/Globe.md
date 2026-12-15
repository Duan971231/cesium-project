# Globe

核心对象 · CesiumJS 1.144.0

`new Cesium.Globe(ellipsoid?)`

地表、地形与影像的载体。默认椭球为 Ellipsoid.default。已有 Viewer 时优先使用 scene.globe，创建时关掉地球则需要判空。

## 参数与成员

| 名称                    | 类型或输入 | 默认值或要求 | 含义或返回值       |
| ----------------------- | ---------- | ------------ | ------------------ |
| show                    | boolean    | true         | 绘制地球           |
| maximumScreenSpaceError | number     | 2            | 地形误差容限，像素 |
| tileCacheSize           | number     | 100          | 缓存瓦片数量目标   |
| depthTestAgainstTerrain | boolean    | false        | 用地形遮挡其他图形 |

## 最小示例

```js
const globe = viewer.scene.globe
const p = Cesium.Cartographic.fromDegrees(120, 30)
console.log(globe.getHeight(p) ?? '尚无地形')
```

getHeight 使用已加载表面。globe.pick(ray, scene) 用射线求表面交点，朝天空时可能没有结果。不要把这里的 2 像素与 3D Tiles 的 16 像素混用。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [Globe](https://cesium.com/learn/cesiumjs/ref-doc/Globe.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

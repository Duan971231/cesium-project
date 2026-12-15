# Cartographic

坐标与数学 · CesiumJS 1.144.0

`new Cesium.Cartographic(longitude?, latitude?, height?)`

存储地理位置，构造器接受弧度。读到度数时用 fromDegrees。

## 参数与成员

| 名称                                      | 类型或输入    | 默认值或要求 | 含义或返回值           |
| ----------------------------------------- | ------------- | ------------ | ---------------------- |
| longitude                                 | number        | 0            | 经度，弧度             |
| latitude                                  | number        | 0            | 纬度，弧度             |
| height                                    | number        | 0            | 椭球高，米             |
| fromCartesian(point, ellipsoid?, result?) | Cartesian3 等 | 默认椭球     | 地心可能返回 undefined |

## 最小示例

```js
const p = Cesium.Cartographic.fromDegrees(120, 30, 80)
console.log(p.latitude, p.height)
```

纬度接近 0.5236，高度为 80。改变高度后需重新转换世界坐标，已有 Cartesian3 不会自动改变。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [Cartographic](https://cesium.com/learn/cesiumjs/ref-doc/Cartographic.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

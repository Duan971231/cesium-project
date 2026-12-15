# Ellipsoid

坐标与数学 · CesiumJS 1.144.0

`new Cesium.Ellipsoid(x?, y?, z?)`

三个半轴定义平滑参考面。地球使用 Ellipsoid.WGS84。空构造器的三轴为零，不能当作地球使用。

## 参数与成员

| 名称        | 类型或输入 | 默认值或要求 | 含义或返回值  |
| ----------- | ---------- | ------------ | ------------- |
| x、y、z     | number     | 各 0         | 非负半轴长度  |
| WGS84       | Ellipsoid  | 内置常量     | 地球参考椭球  |
| UNIT_SPHERE | Ellipsoid  | 内置常量     | 半径为 1 的球 |

## 最小示例

```js
const e = Cesium.Ellipsoid.WGS84
console.log(e.maximumRadius, e.minimumRadius)
```

最大半径约 6378137 米。cartographicToCartesian 与 cartesianToCartographic 要使用同一椭球。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [Ellipsoid](https://cesium.com/learn/cesiumjs/ref-doc/Ellipsoid.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

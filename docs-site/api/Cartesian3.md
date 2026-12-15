# Cartesian3

坐标与数学 · CesiumJS 1.144.0

`new Cesium.Cartesian3(x?, y?, z?)`

表示三维点或向量。地心地固坐标单位是米，方向向量则可以无量纲。

## 参数与成员

| 名称                                                           | 类型或输入             | 默认值或要求     | 含义或返回值 |
| -------------------------------------------------------------- | ---------------------- | ---------------- | ------------ |
| x、y、z                                                        | number                 | 各 0             | 三维分量     |
| fromDegrees(longitude, latitude, height?, ellipsoid?, result?) | 数、数、数、椭球、结果 | 高度 0，默认椭球 | 度转世界坐标 |
| distance(a,b)                                                  | 两个 Cartesian3        | 必填             | 空间直线距离 |
| subtract(a,b,result)                                           | 三个 Cartesian3        | 必填             | 写入 a 减 b  |

## 最小示例

```js
const a = Cesium.Cartesian3.fromDegrees(120, 30, 0)
const b = Cesium.Cartesian3.fromDegrees(120, 30, 20)
console.log(Cesium.Cartesian3.distance(a, b))
```

距离约 20 米。normalize 会改变长度，零向量不能归一化。方向点乘用 dot，求垂直向量用 cross。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [Cartesian3](https://cesium.com/learn/cesiumjs/ref-doc/Cartesian3.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

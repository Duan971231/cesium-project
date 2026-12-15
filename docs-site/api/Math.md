# Math

坐标与数学 · CesiumJS 1.144.0

`Cesium.Math`

Cesium 的数学工具命名空间。JavaScript 全局 Math 和 Cesium.Math 提供不同的方法。

## 参数与成员

| 名称                 | 类型或输入  | 默认值或要求 | 含义或返回值 |
| -------------------- | ----------- | ------------ | ------------ |
| toRadians(degrees)   | number      | 必填         | 度转弧度     |
| toDegrees(radians)   | number      | 必填         | 弧度转度     |
| clamp(value,min,max) | 三个 number | 必填         | 限制在闭区间 |
| EPSILON6             | number      | 0.000001     | 容差常量     |

## 最小示例

```js
console.log(Cesium.Math.toDegrees(Math.PI), Cesium.Math.clamp(120, 0, 100))
```

结果为 180 和 100。误差判断要结合单位，同样的容差在角度与米中代表不同距离。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [Math](https://cesium.com/learn/cesiumjs/ref-doc/Math.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

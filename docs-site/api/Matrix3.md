# Matrix3

坐标与数学 · CesiumJS 1.144.0

`new Cesium.Matrix3(...)`

3×3 矩阵常用于旋转。九个可选数值默认全为 0，单位矩阵用 Matrix3.IDENTITY。

## 参数与成员

| 名称                                   | 类型或输入            | 默认值或要求 | 含义或返回值 |
| -------------------------------------- | --------------------- | ------------ | ------------ |
| fromRotationZ(angle,result?)           | 弧度、Matrix3         | 新建结果     | 绕 Z 旋转    |
| multiplyByVector(matrix,vector,result) | 矩阵、两个 Cartesian3 | 必填         | 变换向量     |

## 最小示例

```js
const r = Cesium.Matrix3.fromRotationZ(Math.PI / 2)
console.log(Cesium.Matrix3.multiplyByVector(r, Cesium.Cartesian3.UNIT_X, new Cesium.Cartesian3()))
```

得到接近 Y 轴的向量。构造器按行传参，内部索引按列存储。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [Matrix3](https://cesium.com/learn/cesiumjs/ref-doc/Matrix3.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

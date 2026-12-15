# Matrix4

坐标与数学 · CesiumJS 1.144.0

`new Cesium.Matrix4(...)`

4×4 矩阵可组合平移、缩放和旋转。16 个可选数值默认全为 0，无变换请用 Matrix4.IDENTITY。

## 参数与成员

| 名称                                | 类型或输入          | 默认值或要求 | 含义或返回值 |
| ----------------------------------- | ------------------- | ------------ | ------------ |
| fromTranslation(v,result?)          | Cartesian3、Matrix4 | 新建结果     | 生成平移矩阵 |
| multiplyByPoint(m,p,result)         | 矩阵、点、结果      | 必填         | 包含平移     |
| multiplyByPointAsVector(m,v,result) | 矩阵、向量、结果    | 必填         | 忽略平移     |

## 最小示例

```js
const m = Cesium.Matrix4.fromTranslation(new Cesium.Cartesian3(10, 0, 0))
console.log(Cesium.Matrix4.multiplyByPoint(m, Cesium.Cartesian3.UNIT_X, new Cesium.Cartesian3()))
```

X 分量为 11。改成 multiplyByPointAsVector 则为 1。矩阵相乘时，右侧变换先作用于列向量。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [Matrix4](https://cesium.com/learn/cesiumjs/ref-doc/Matrix4.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

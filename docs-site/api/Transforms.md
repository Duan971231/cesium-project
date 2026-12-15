# Transforms

坐标与数学 · CesiumJS 1.144.0

`Cesium.Transforms`

静态工具，负责参考系变换。局部东、北、天坐标系简称 ENU。

## 参数与成员

| 名称                                                 | 类型或输入                     | 默认值或要求       | 含义或返回值     |
| ---------------------------------------------------- | ------------------------------ | ------------------ | ---------------- |
| eastNorthUpToFixedFrame(origin, ellipsoid?, result?) | Cartesian3、Ellipsoid、Matrix4 | 默认椭球，新建结果 | 局部到地心的矩阵 |
| headingPitchRollQuaternion(origin,hpr,...)           | Cartesian3、HeadingPitchRoll   | 默认 ENU           | 实体姿态四元数   |

## 最小示例

```js
const origin = Cesium.Cartesian3.fromDegrees(120, 30)
const frame = Cesium.Transforms.eastNorthUpToFixedFrame(origin)
console.log(
  Cesium.Matrix4.multiplyByPoint(frame, new Cesium.Cartesian3(10, 0, 0), new Cesium.Cartesian3()),
)
```

结果是锚点以东约十米的世界坐标。变换方向相反时先求逆矩阵。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [Transforms](https://cesium.com/learn/cesiumjs/ref-doc/Transforms.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

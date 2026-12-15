# Quaternion

坐标与数学 · CesiumJS 1.144.0

`new Cesium.Quaternion(x?, y?, z?, w?)`

四元数可表示旋转。四个分量默认均为 0，表示无旋转请使用 Quaternion.IDENTITY。

## 参数与成员

| 名称                                | 类型或输入         | 默认值或要求 | 含义或返回值       |
| ----------------------------------- | ------------------ | ------------ | ------------------ |
| fromAxisAngle(axis, angle, result?) | 方向、弧度、四元数 | 新建结果     | 由非零轴与角度创建 |
| slerp(start,end,t,result)           | 两旋转、比例、结果 | 必填         | 球面插值           |

## 最小示例

```js
const end = Cesium.Quaternion.fromAxisAngle(Cesium.Cartesian3.UNIT_Z, Math.PI)
console.log(Cesium.Quaternion.slerp(Cesium.Quaternion.IDENTITY, end, 0.5, new Cesium.Quaternion()))
```

得到半程旋转。四元数的 x、y、z 不能直接当作三个欧拉角。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [Quaternion](https://cesium.com/learn/cesiumjs/ref-doc/Quaternion.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

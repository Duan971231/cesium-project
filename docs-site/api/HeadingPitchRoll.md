# HeadingPitchRoll

坐标与数学 · CesiumJS 1.144.0

`new Cesium.HeadingPitchRoll(heading?, pitch?, roll?)`

描述相对于参考系的姿态。三个构造参数用弧度，角度输入可用 fromDegrees。

## 参数与成员

| 名称    | 类型或输入 | 默认值或要求 | 含义或返回值 |
| ------- | ---------- | ------------ | ------------ |
| heading | number     | 0            | 绕负 Z 轴    |
| pitch   | number     | 0            | 绕负 Y 轴    |
| roll    | number     | 0            | 绕正 X 轴    |

## 最小示例

```js
const hpr = Cesium.HeadingPitchRoll.fromDegrees(90, 0, 0)
console.log(hpr.heading)
```

结果约为 1.5708。模型前向轴由建模方式决定，不能直接套用相机朝向。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [HeadingPitchRoll](https://cesium.com/learn/cesiumjs/ref-doc/HeadingPitchRoll.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

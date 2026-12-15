# 局部坐标与模型姿态

进阶篇 · CesiumJS 1.144.0

从某地点向东移 100 米，不能在经度上直接加 100。先把该地点当作局部原点，将东、北、天三个方向作为 X、Y、Z 轴，这个坐标系通常称为 ENU。

```js
const origin = Cesium.Cartesian3.fromDegrees(120, 30, 50)
const frame = Cesium.Transforms.eastNorthUpToFixedFrame(origin)
const local = new Cesium.Cartesian3(100, 0, 0)
const world = Cesium.Matrix4.multiplyByPoint(frame, local, new Cesium.Cartesian3())
console.log(Cesium.Cartesian3.distance(origin, world))
const hpr = Cesium.HeadingPitchRoll.fromDegrees(90, 0, 0)
const rotation = Cesium.Transforms.headingPitchRollQuaternion(origin, hpr)
console.log(rotation)
```

## 点和方向的差别

结果距离约 100 米。局部点需要包含原点的平移。若只是把「向东」的方向转成世界方向，用 `multiplyByPointAsVector` 忽略平移。ENU 是局部切平面，大范围沿地表移动不能一直沿切线走。

## 给模型设置姿态

position 决定模型放在哪里，orientation 接受四元数。把上面的 origin 和 rotation 作为这两项即可。若模型横躺，先确认建模软件导出时的竖直轴和前向轴。参见 [Transforms](/api/Transforms)、[四元数](/api/Quaternion)。

---

官方 API · [Transforms](https://cesium.com/learn/cesiumjs/ref-doc/Transforms.html) · [Matrix4](https://cesium.com/learn/cesiumjs/ref-doc/Matrix4.html) · [HeadingPitchRoll](https://cesium.com/learn/cesiumjs/ref-doc/HeadingPitchRoll.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

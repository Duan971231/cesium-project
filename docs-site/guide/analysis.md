# 距离与面积

高级篇 · CesiumJS 1.144.0

同一对点至少有三种常用距离。空间直线是两点之间的弦长，测地线沿椭球表面，贴地距离还要追踪实际起伏。

```js
const a = Cesium.Cartographic.fromDegrees(0, 0)
const b = Cesium.Cartographic.fromDegrees(90, 0)
const p = Cesium.Cartographic.toCartesian(a)
const q = Cesium.Cartographic.toCartesian(b)
console.log(Cesium.Cartesian3.distance(p, q))
console.log(new Cesium.EllipsoidGeodesic(a, b).surfaceDistance)
```

## 验算距离

赤道上相差四分之一圈。取赤道半径 R，弦长约 √2 × R，弧长约 π × R / 2。两次输出应分别约 902 万和 1002 万米。测地线距离不包含两端高差。贴地量算需沿路径加密、采样地形并累加相邻三维距离。

## 小范围面积

把顶点变到同一局部米制平面。按顺序求每条边的 x₁y₂ − x₂y₁，包含末点到首点，求和后取绝对值再除以二。顶点 (0,0)、(100,0)、(0,50) 的三角形面积为 2500 平方米。孔洞要扣除，跨大范围需选适合的椭球或等面积方法。不能直接把经纬度算出的平方度当平方米。

---

官方 API · [EllipsoidGeodesic](https://cesium.com/learn/cesiumjs/ref-doc/EllipsoidGeodesic.html) · [Cartographic](https://cesium.com/learn/cesiumjs/ref-doc/Cartographic.html) · [Cartesian3](https://cesium.com/learn/cesiumjs/ref-doc/Cartesian3.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

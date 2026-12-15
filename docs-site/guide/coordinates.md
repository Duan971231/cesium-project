# 坐标转换

基础篇 · CesiumJS 1.144.0

同一个点可以写成经纬度，也可以写成地心三维向量。前者方便人读，后者便于相机定位和向量计算。

## 度、弧度与米

| 输入           | 方法                       | 输出                         |
| -------------- | -------------------------- | ---------------------------- |
| 度、度、米     | Cartesian3.fromDegrees     | 世界坐标                     |
| 弧度、弧度、米 | Cartesian3.fromRadians     | 世界坐标                     |
| 世界坐标       | Cartographic.fromCartesian | 弧度、弧度、米，地心可能无解 |
| 弧度           | Cesium.Math.toDegrees      | 度                           |

```js
const world = Cesium.Cartesian3.fromDegrees(120, 30, 350)
const geo = Cesium.Cartographic.fromCartesian(world)
if (geo) {
  console.log(Cesium.Math.toDegrees(geo.longitude), Cesium.Math.toDegrees(geo.latitude), geo.height)
}
```

结果接近 120、30、350。浮点运算可能带来末位误差。`new Cesium.Cartesian3(120, 30, 350)` 则直接构造三个分量，在世界坐标语境下会落到地球内部。

## 批量输入

`fromDegreesArray([120,30,121,31])` 每两个数一组，得到两个点。含高度时用 `fromDegreesArrayHeights([120,30,10,121,31,20])`。检查数组长度、有限数值、纬度范围和单位后再转换。

试着把 30° 换为 π/6 弧度，使用 `fromRadians` 验证两点距离接近零。参阅 [Cartesian3](/api/Cartesian3) 和 [Cartographic](/api/Cartographic)。

---

官方 API · [Cartesian3](https://cesium.com/learn/cesiumjs/ref-doc/Cartesian3.html) · [Cartographic](https://cesium.com/learn/cesiumjs/ref-doc/Cartographic.html) · [Math](https://cesium.com/learn/cesiumjs/ref-doc/Math.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

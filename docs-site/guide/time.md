# 时间与动态属性

进阶篇 · CesiumJS 1.144.0

Property 表示一个可以按时间查询的值。ConstantProperty 一直返回同一个值，CallbackProperty 在查询时执行函数，SampledPositionProperty 根据带时间的位置样本计算中间位置。

## 让点在十秒内移动

```js
const begin = Cesium.JulianDate.now()
const end = Cesium.JulianDate.addSeconds(begin, 10, new Cesium.JulianDate())
const path = new Cesium.SampledPositionProperty()
path.addSample(begin, Cesium.Cartesian3.fromDegrees(119, 30, 20000))
path.addSample(end, Cesium.Cartesian3.fromDegrees(121, 30, 20000))
viewer.entities.add({ position: path, point: { pixelSize: 18, color: Cesium.Color.CYAN } })
Object.assign(viewer.clock, {
  startTime: begin,
  stopTime: end,
  currentTime: begin.clone(),
  clockRange: Cesium.ClockRange.LOOP_STOP,
  multiplier: 1,
  shouldAnimate: true,
})
viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(120, 30, 500000) })
```

## 三个预测

1. 把 multiplier 改为 2，模拟十秒只用约五秒。
2. 改为 CLAMPED，时间推进到终点后不会自动回到起点。
3. 删掉时钟配置，第一课默认暂停，当前时刻也可能不在样本范围内。

默认线性插值发生在三维坐标之间，两个等高端点之间的直线可能低于该高度。长途贴地轨迹应加密路线并采用实际高程。查看 [Clock](/api/Clock) 和 [JulianDate](/api/JulianDate)。

---

官方 API · [SampledPositionProperty](https://cesium.com/learn/cesiumjs/ref-doc/SampledPositionProperty.html) · [CallbackProperty](https://cesium.com/learn/cesiumjs/ref-doc/CallbackProperty.html) · [Clock](https://cesium.com/learn/cesiumjs/ref-doc/Clock.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

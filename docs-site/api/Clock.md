# Clock

核心对象 · CesiumJS 1.144.0

`new Cesium.Clock(options?)` 管理模拟时间。Viewer 已提供 `viewer.clock`，一般直接调整现有对象。

| 可选参数      | 类型       | 默认值或规则                                             | 含义               |
| ------------- | ---------- | -------------------------------------------------------- | ------------------ |
| currentTime   | JulianDate | 优先取 startTime，只给 stopTime 时取其前一天，否则取现在 | 初始时刻           |
| startTime     | JulianDate | currentTime                                              | 起始               |
| stopTime      | JulianDate | startTime 后一天                                         | 结束               |
| multiplier    | number     | 1                                                        | 速率，负数反向     |
| clockStep     | ClockStep  | SYSTEM_CLOCK_MULTIPLIER                                  | 依据实际时间差推进 |
| clockRange    | ClockRange | UNBOUNDED                                                | 是否限制范围       |
| canAnimate    | boolean    | true                                                     | 数据状态允许推进   |
| shouldAnimate | boolean    | false                                                    | 用户希望播放       |

开始晚于结束会抛出 DeveloperError。`tick()` 返回当前 JulianDate 并触发 onTick，即使时间暂停也可触发回调。Viewer 默认循环已负责 tick，无需额外定时器。

```js
const clock = viewer.clock
clock.multiplier = 10
clock.shouldAnimate = true
const off = clock.onTick.addEventListener((c) => {
  document.title = Cesium.JulianDate.toIso8601(c.currentTime, 0)
})
setTimeout(off, 3000)
```

回调三秒后解除，时钟仍继续运行。`SYSTEM_CLOCK` 会同步系统时间并影响倍率和播放状态，做回放优先使用 `SYSTEM_CLOCK_MULTIPLIER`。

---

官方 API · [Clock](https://cesium.com/learn/cesiumjs/ref-doc/Clock.html) · [ClockStep](https://cesium.com/learn/cesiumjs/ref-doc/ClockStep.html) · [ClockRange](https://cesium.com/learn/cesiumjs/ref-doc/ClockRange.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

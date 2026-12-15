# 枚举与单位

查阅入口 · CesiumJS 1.144.0

用枚举名称表达意图。数字常量只在所属类型中有意义，不能把另一种枚举里相同的数字直接套用。

## 高频选项

| 枚举                 | 常用成员                                              | 使用场合                             |
| -------------------- | ----------------------------------------------------- | ------------------------------------ |
| SceneMode            | SCENE3D、SCENE2D、COLUMBUS_VIEW                       | 场景模式                             |
| HeightReference      | NONE、CLAMP_TO_GROUND、RELATIVE_TO_GROUND             | 绝对高度、贴地、相对地表             |
| ArcType              | NONE、GEODESIC、RHUMB                                 | 空间直线、测地线、恒向线             |
| ClockRange           | UNBOUNDED、CLAMPED、LOOP_STOP                         | 不限制、限制两端、正向越过末端后循环 |
| ClockStep            | TICK_DEPENDENT、SYSTEM_CLOCK_MULTIPLIER、SYSTEM_CLOCK | 按帧、按实际间隔乘倍率、系统时间     |
| ScreenSpaceEventType | LEFT_CLICK、RIGHT_CLICK、MOUSE_MOVE                   | 左键、右键、移动                     |
| VerticalOrigin       | TOP、CENTER、BOTTOM                                   | 图标与文字锚点                       |
| LabelStyle           | FILL、OUTLINE、FILL_AND_OUTLINE                       | 文字绘制                             |
| ShadowMode           | DISABLED、ENABLED、CAST_ONLY、RECEIVE_ONLY            | 投射或接收阴影                       |

## 同一个数放在哪里

输入经纬度时 `fromDegrees` 用度，Cartographic 构造器用弧度。常见高度和地心距离用米，屏幕偏移和折线宽用像素，飞行 duration 用秒。`Color.fromBytes` 用 0 到 255，而 `withAlpha` 用 0 到 1。

```js
viewer.clock.clockRange = Cesium.ClockRange.CLAMPED
viewer.clock.shouldAnimate = true
```

---

官方 API · [ClockRange](https://cesium.com/learn/cesiumjs/ref-doc/ClockRange.html) · [ArcType](https://cesium.com/learn/cesiumjs/ref-doc/ArcType.html) · [HeightReference](https://cesium.com/learn/cesiumjs/ref-doc/HeightReference.html) · [ScreenSpaceEventType](https://cesium.com/learn/cesiumjs/ref-doc/ScreenSpaceEventType.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

# 理解场景与控件

基础篇 · CesiumJS 1.144.0

把一个网页拆为三层。最外层 [Viewer](/api/Viewer) 管控件、时钟和数据源。内部 [Scene](/api/Scene) 负责绘制。场景里的 [Globe](/api/Globe) 表示地球表面，相机决定能看到哪一部分。

## 找到正确的开关

| 需求               | 设置位置                   | 省略时               |
| ------------------ | -------------------------- | -------------------- |
| 隐藏时间轴         | 创建 Viewer 时填 timeline  | 显示                 |
| 让模拟时间前进     | viewer.clock.shouldAnimate | 初始暂停             |
| 隐藏整颗地球       | viewer.scene.globe.show    | 显示                 |
| 只保留画布相关功能 | 创建 CesiumWidget          | 由调用方自行组织界面 |

```js
console.log(viewer.camera === viewer.scene.camera)
viewer.scene.globe.show = false
setTimeout(() => {
  if (!viewer.isDestroyed()) viewer.scene.globe.show = true
}, 2000)
```

输出 true。地球隐藏两秒后恢复，实体由另一套集合管理。试着把第一课的 `timeline` 改为 true，观察出现的时间轴是否会自己播放。

## 视图模式

`SCENE3D` 可以绕球观察，`SCENE2D` 把地图铺平，`COLUMBUS_VIEW` 在展开的地图上保留高度。`scene.morphTo2D(0)` 立即切换。创建时打开 `scene3DOnly` 就不适合需要模式切换的页面。

---

官方 API · [Viewer](https://cesium.com/learn/cesiumjs/ref-doc/Viewer.html) · [Scene](https://cesium.com/learn/cesiumjs/ref-doc/Scene.html) · [Globe](https://cesium.com/learn/cesiumjs/ref-doc/Globe.html) · [CesiumWidget](https://cesium.com/learn/cesiumjs/ref-doc/CesiumWidget.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

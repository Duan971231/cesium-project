# 鼠标事件与拾取

进阶篇 · CesiumJS 1.144.0

单击地图有三种不同问题。点中了谁，用 scene.pick。经纬度在哪，用射线与地球表面求交。想取屋顶，用深度拾取。下面同时查看对象和地面。

```js
const scene = viewer.scene
const handler = new Cesium.ScreenSpaceEventHandler(scene.canvas)
handler.setInputAction(({ position }) => {
  const hit = scene.pick(position)
  const ray = viewer.camera.getPickRay(position)
  const ground = ray && scene.globe.pick(ray, scene)
  if (!ground) return console.log('没有命中地面')
  const p = scene.ellipsoid.cartesianToCartographic(ground)
  if (!p) return
  console.log(hit?.id?.id, Cesium.Math.toDegrees(p.longitude), Cesium.Math.toDegrees(p.latitude))
}, Cesium.ScreenSpaceEventType.LEFT_CLICK)
```

## 怎么检查

点金点时可能读到实体 id，点旁边的地球仍能读出经纬度，点天空应提示没有交点。`hit.id` 可能是 Entity 或自定义标识，不能假设总有第二层 id。移动事件使用 `endPosition`，与点击的 position 不同。

## 解绑与深度

`scene.pickPositionSupported` 为真时才尝试 `scene.pickPosition(position)`。透明物体和空白背景可能缺少有效深度。离开页面时对自己创建的 handler 调用 `destroy()`。若复用 Viewer 自带事件对象，只移除自己注册的动作。

---

官方 API · [ScreenSpaceEventHandler](https://cesium.com/learn/cesiumjs/ref-doc/ScreenSpaceEventHandler.html) · [ScreenSpaceEventType](https://cesium.com/learn/cesiumjs/ref-doc/ScreenSpaceEventType.html) · [Scene](https://cesium.com/learn/cesiumjs/ref-doc/Scene.html) · [Globe](https://cesium.com/learn/cesiumjs/ref-doc/Globe.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

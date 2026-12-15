# 相机和视角

基础篇 · CesiumJS 1.144.0

想看一个地点，要同时决定眼睛在哪、朝向哪里。把地点坐标当作相机坐标，眼睛就可能与地面重合。

## 第一次飞行

```js
viewer.camera.flyTo({
  destination: Cesium.Cartesian3.fromDegrees(120, 30, 450000),
  orientation: {
    heading: Cesium.Math.toRadians(0),
    pitch: Cesium.Math.toRadians(-90),
    roll: 0,
  },
  duration: 3,
  complete: () => console.log('飞行结束'),
  cancel: () => console.log('飞行被取消'),
})
```

从高空飞近金点。`duration` 单位是秒，省略时由引擎估计。将 pitch 改成 −45°，同一位置的相机会看向斜前方，原来的点可能离开视野。

## 按目标选择方法

- 已知相机位置，希望立即到达，用 `camera.setView`。
- 已知相机位置，想保留移动过程，用 `camera.flyTo`。
- 只知道实体，要自动框住它，用 `viewer.zoomTo(entity)`，检查异步返回的布尔值。
- 让相机绕目标旋转用 `camera.lookAt`。结束后以 `camera.lookAtTransform(Cesium.Matrix4.IDENTITY)` 恢复参考系。

[Camera 参数表](/api/Camera) 列出了角度默认值、回调和视角保存方法。

---

官方 API · [Camera](https://cesium.com/learn/cesiumjs/ref-doc/Camera.html) · [Viewer](https://cesium.com/learn/cesiumjs/ref-doc/Viewer.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

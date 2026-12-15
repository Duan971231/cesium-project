# 性能与排错

工程篇 · CesiumJS 1.144.0

先判断问题发生在初始化、资源加载还是每帧绘制。用[第一课](./start)建立基线，再逐项添加自己的数据。

## 常见现象

| 现象             | 第一项检查         | 如何缩小范围                   |
| ---------------- | ------------------ | ------------------------------ |
| 页面空白         | 容器实际尺寸       | 确认 canvas 存在并有高度       |
| 线程脚本报语法错 | 资源响应正文       | HTTP 200 也可能返回了首页 HTML |
| 有球无图         | 影像层与网络       | 确认不是刻意关闭了 baseLayer   |
| 点线消失         | 坐标、时间和高度   | 先画已知位置的高亮点           |
| 加载慢           | 下载耗时或解码     | 比较首次和再次加载             |
| 退出后仍占资源   | 监听器、动画与实例 | 比较多次挂载卸载后的数量       |

## 测量一次优化

固定分辨率、相机和数据量。打开 `viewer.scene.debugShowFramesPerSecond = true` 观察静止和拖动时的帧率。每次只改变一项。静态场景可以测试按需模式。

```js
viewer.scene.requestRenderMode = true
viewer.scene.maximumRenderTimeChange = Infinity
viewer.scene.requestRender()
```

这会忽略仅由模拟时间变化带来的绘制请求。动画若停住，请恢复阈值或主动安排新帧。静止时少画帧与移动时更流畅是两个不同的验收目标。

---

官方 API · [Scene](https://cesium.com/learn/cesiumjs/ref-doc/Scene.html) · [Viewer](https://cesium.com/learn/cesiumjs/ref-doc/Viewer.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

# 瓦片与屏幕误差

原理篇 · CesiumJS 1.144.0

LOD 是细节层级。相同的十米误差出现在十公里外和十米外，画面影响截然不同。引擎根据视野和误差选择合适层级。

## 估算屏幕误差

在简化的透视投影下，可用「几何误差 × 画布高度 ÷ (2 × 观察距离 × tan(垂直视场角 / 2))」估计像素误差。假设几何误差为 10 米，画布高 1000 像素，距离 1000 米，垂直视场角 90°，结果约 5 像素。距离减半，估算误差变成 10 像素。

## 取舍

[Globe](/api/Globe) 的地形误差和 [Cesium3DTileset](/api/Cesium3DTileset) 的集合误差分别控制。降低阈值通常会请求更多细节。实际选择还受动态误差、瓦片可用性和缓存预算影响。

固定相机路径，只改变一个阈值。记录首屏可见时间、请求数和停止移动后变清晰的时间。若最高层资源本身模糊，继续降低阈值不能恢复缺失细节。

---

官方 API · [Globe](https://cesium.com/learn/cesiumjs/ref-doc/Globe.html) · [Cesium3DTileset](https://cesium.com/learn/cesiumjs/ref-doc/Cesium3DTileset.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

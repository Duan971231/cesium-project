# Scene

核心对象 · CesiumJS 1.144.0

`viewer.scene`

场景组织绘制和拾取。一般从 Viewer 获取；独立创建 new Cesium.Scene({ canvas }) 时 canvas 为必填画布。

## 参数与成员

| 名称                            | 类型或输入             | 默认值或要求 | 含义或返回值             |
| ------------------------------- | ---------------------- | ------------ | ------------------------ |
| requestRenderMode               | boolean                | false        | 只在需要时绘制           |
| maximumRenderTimeChange         | number                 | 0 秒         | 模拟时间变化触发帧       |
| pick(position, width?, height?) | Cartesian2、两个数     | 3 × 3 像素   | 返回命中对象或 undefined |
| pickPosition(position, result?) | Cartesian2、Cartesian3 | 新建结果     | 由深度恢复位置，可能为空 |

## 最小示例

```js
const scene = viewer.scene
scene.requestRenderMode = true
scene.backgroundColor = Cesium.Color.BLACK
scene.requestRender()
```

requestRender() 调度新帧，preRender 和 postRender 分别位于绘制前后。先检查 pickPositionSupported 再读取深度。背景可能被天空盒挡住。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [Scene](https://cesium.com/learn/cesiumjs/ref-doc/Scene.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

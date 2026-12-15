# CesiumWidget

核心对象 · CesiumJS 1.144.0

`new Cesium.CesiumWidget(container, options?)`

直接把场景放进 DOM。container 是必填的元素或 id。需要时间轴、信息框和控件组合时优先选 [Viewer](./Viewer)。

## 参数与成员

| 名称                 | 类型或输入            | 默认值或要求 | 含义或返回值  |
| -------------------- | --------------------- | ------------ | ------------- |
| baseLayer            | ImageryLayer 或 false | 默认世界影像 | 传 false 关闭 |
| useDefaultRenderLoop | boolean               | true         | 自动绘制      |
| requestRenderMode    | boolean               | false        | 按需绘制      |
| sceneMode            | SceneMode             | SCENE3D      | 初始模式      |

## 最小示例

```js
const widget = new Cesium.CesiumWidget('earth', { baseLayer: false })
console.log(widget.scene.camera.positionWC)
```

在第一课中用此片段替换整个业务脚本，保留容器和库。若关闭默认循环，需要自己调用 resize() 和 render()。离开页面时调用 destroy()。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [CesiumWidget](https://cesium.com/learn/cesiumjs/ref-doc/CesiumWidget.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

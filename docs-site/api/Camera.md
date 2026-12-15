# Camera

核心对象 · CesiumJS 1.144.0

通过 `viewer.camera` 取得。可直接构造 `new Cesium.Camera(scene)`，但另建实例不会自动替换场景正在使用的相机。

## setView 与 flyTo

| 选项                | 类型                    | 默认值                                 | 哪些方法可用         |
| ------------------- | ----------------------- | -------------------------------------- | -------------------- |
| destination         | Cartesian3 或 Rectangle | setView 省略时保留当前位置，flyTo 必填 | 两者                 |
| orientation         | 方向对象                | 通常朝下、北向上                       | 两者                 |
| orientation.heading | number                  | 0                                      | 航向角，弧度         |
| orientation.pitch   | number                  | −π/2                                   | 俯仰角，弧度         |
| orientation.roll    | number                  | 0                                      | 横滚角，弧度         |
| convert             | boolean                 | true                                   | 非三维视图的坐标转换 |
| duration            | number                  | 根据距离估计                           | flyTo，秒            |
| maximumHeight       | number                  | 自动估算                               | flyTo，飞行最高点    |
| complete、cancel    | 函数                    | 无                                     | flyTo 完成或取消回调 |

`orientation` 也可用 direction 和 up 两个向量描述，需成对提供。两个方法都没有 Promise 返回值，若要等待动画结束请用回调。`cancelFlight()` 取消当前飞行。

## 保存世界坐标视角

```js
const camera = viewer.camera
const snapshot = {
  destination: camera.positionWC.clone(),
  orientation: { direction: camera.directionWC.clone(), up: camera.upWC.clone() },
}
camera.setView(snapshot)
```

`positionWC` 是世界坐标，`positionCartographic.height` 是椭球高。保存时复制向量，避免后续相机变化影响旧值。监听 `moveEnd` 适合在移动完成后查询数据。参见[三秒飞行](/guide/camera)。

---

官方 API · [Camera](https://cesium.com/learn/cesiumjs/ref-doc/Camera.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

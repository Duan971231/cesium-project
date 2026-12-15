# ModelGraphics

实体与图形 · CesiumJS 1.144.0

`new Cesium.ModelGraphics(options?)` 描述实体模型的显示方式。添加到 [Entity](./Entity) 时也可直接传选项对象，由实体创建图形属性。

## 构造选项

下表按 CesiumJS 1.144.0 整理。— 表示没有固定默认值或未提供该项。图形列出的是显示时的缺省效果，未设置的属性本身可能仍是 undefined。Property 表示可随时间取值的属性。

| 参数                         | 类型                                                      | 必填 | 默认值或省略行为           | 作用               |
| ---------------------------- | --------------------------------------------------------- | ---- | -------------------------- | ------------------ |
| `show`                       | `Property \| boolean`                                     | 否   | `true`                     | 显示               |
| `uri`                        | `Property \| string \| Resource`                          | 否   | —                          | glTF 或 GLB 地址   |
| `scale`                      | `Property \| number`                                      | 否   | `1.0`                      | 等比缩放           |
| `enableVerticalExaggeration` | `Property \| boolean`                                     | 否   | `true`                     | 允许垂直夸张       |
| `minimumPixelSize`           | `Property \| number`                                      | 否   | `0.0`                      | 屏幕最小尺寸       |
| `maximumScale`               | `Property \| number`                                      | 否   | —                          | 最大缩放           |
| `incrementallyLoadTextures`  | `Property \| boolean`                                     | 否   | `true`                     | 渐进加载纹理       |
| `runAnimations`              | `Property \| boolean`                                     | 否   | `true`                     | 运行内置动画       |
| `clampAnimations`            | `Property \| boolean`                                     | 否   | `true`                     | 动画区间外保持端点 |
| `shadows`                    | `Property \| ShadowMode`                                  | 否   | `ShadowMode.ENABLED`       | 阴影               |
| `heightReference`            | `Property \| HeightReference`                             | 否   | `HeightReference.NONE`     | 高度参照           |
| `silhouetteColor`            | `Property \| Color`                                       | 否   | `Color.RED`                | 轮廓色             |
| `silhouetteSize`             | `Property \| number`                                      | 否   | `0.0`                      | 轮廓宽度           |
| `color`                      | `Property \| Color`                                       | 否   | `Color.WHITE`              | 混合颜色           |
| `colorBlendMode`             | `Property \| ColorBlendMode`                              | 否   | `ColorBlendMode.HIGHLIGHT` | 混合模式           |
| `colorBlendAmount`           | `Property \| number`                                      | 否   | `0.5`                      | 混合比例           |
| `imageBasedLightingFactor`   | `Property \| Cartesian2`                                  | 否   | `new Cartesian2(1.0, 1.0)` | 环境光因子         |
| `environmentMapOptions`      | `PropertyBag \| Object<string, *>`                        | 否   | —                          | 环境贴图设置       |
| `lightColor`                 | `Property \| Color`                                       | 否   | —                          | 光源颜色           |
| `distanceDisplayCondition`   | `Property \| DistanceDisplayCondition`                    | 否   | —                          | 可见距离           |
| `nodeTransformations`        | `PropertyBag \| Object<string, TranslationRotationScale>` | 否   | —                          | 节点变换           |
| `articulations`              | `PropertyBag \| Object<string, number>`                   | 否   | —                          | 关节参数           |
| `clippingPlanes`             | `Property \| ClippingPlaneCollection`                     | 否   | —                          | 裁剪面             |
| `customShader`               | `Property \| CustomShader`                                | 否   | —                          | 自定义着色器       |

## 最小示例

在[第一课](/guide/start)的脚本中加入以下代码。示例需要自备同目录的 building.glb。最小像素尺寸可以使远处模型仍然清晰，但无法用于衡量实际大小。模型位置与整体朝向由 Entity 管理。

```js
const item = viewer.entities.add({
  position: Cesium.Cartesian3.fromDegrees(120, 30, 100),
  model: { uri: './building.glb', minimumPixelSize: 48, maximumScale: 200 },
})
```

## 读取和修改

`item.model.show?.getValue(viewer.clock.currentTime)` 读取显式设置的显示属性。初次读取可能为 undefined，渲染仍使用默认值。要隐藏该图形，可给 `item.model.show` 赋 `new Cesium.ConstantProperty(false)`。同一实体的其他图形不受影响。

---

官方 API · [ModelGraphics](https://cesium.com/learn/cesiumjs/ref-doc/ModelGraphics.html) · [Entity](https://cesium.com/learn/cesiumjs/ref-doc/Entity.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

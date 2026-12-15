# 经纬度与屏幕拾取

基础篇 · CesiumJS 1.144.0

鼠标指向地球时，先决定要读地表还是屋顶。同一个屏幕像素沿视线可能穿过多个表面。

## 四种表达

| 表达       | 示例                            | 单位                   |
| ---------- | ------------------------------- | ---------------------- |
| 屏幕位置   | Cartesian2                      | 相对画布的像素         |
| 经纬度输入 | 119.1679，25.82                 | 度，经度在前           |
| 地理位置   | Cartographic                    | 经纬度为弧度，高度为米 |
| 地心坐标   | Cartesian3.fromDegrees 的返回值 | 三个轴上的米数         |

## 从像素到地表

以下是工作台鼠标读数的核心路径。鼠标移到天空时射线可能落空，界面应清空旧值。

```ts
import { Math as CesiumMath, type Cartesian2, type Viewer } from 'cesium'

function readGround(viewer: Viewer, pixel: Cartesian2) {
  const { camera, scene } = viewer
  const ray = camera.getPickRay(pixel)
  const hit = ray && scene.globe.pick(ray, scene)
  const p = hit && scene.ellipsoid.cartesianToCartographic(hit)
  if (!p) return null
  return [CesiumMath.toDegrees(p.longitude), CesiumMath.toDegrees(p.latitude), p.height]
}
```

## 对照实验

要知道点中了哪个对象，用 `scene.pick`。要获取可见模型表面的位置，检查 `pickPositionSupported` 后再尝试 `scene.pickPosition`，并处理空值。沿山脊移动鼠标，比较地形开关前后的读数。

## 动手验证

<CaseGallery ids="2-3-6 2-3-1" />

[浏览全部案例](/cases) · [资料与版本](/resources)

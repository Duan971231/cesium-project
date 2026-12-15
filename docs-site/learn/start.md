# 从零创建地球

基础篇 · CesiumJS 1.144.0

第一课先让一个红色多边形和数字标签出现在地球上。打开下方案例即可观察结果。想在本地跟着改，先从项目根目录启动开发环境。

## 跑通本地项目

1. 按仓库的 `.node-version` 选择 Node.js 版本，用 `yarn install` 安装锁文件中的依赖。
2. 运行 `yarn dev`。启动脚本会同步 Cesium 静态资源，并同时启动主站与文档服务。从主站地址进入「学习文档」。
3. 打开「地图工作台」，拖动地球，观察鼠标位置读数。若画布空白，先查容器高度和控制台首条错误，再查底图请求。

## 最小地球

在已有 Cesium 静态资源配置的页面中，准备一个有高度的容器。下面的 TypeScript 函数只负责创建和释放地球，可在组件挂载后调用。关闭默认底图后，即使没有影像服务，也能测试几何体。

```ts
import { Cartesian3, Color, Viewer } from 'cesium'
import 'cesium/Build/Cesium/Widgets/widgets.css'

export function mountEarth(container: HTMLElement) {
  if (!container.clientHeight) throw new Error('请先设置地图容器高度')
  const viewer = new Viewer(container, { baseLayerPicker: false, baseLayer: false })
  try {
    viewer.entities.add({
      position: Cartesian3.fromDegrees(105, 26, 100),
      point: { pixelSize: 12, color: Color.ORANGE },
    })
    viewer.camera.setView({ destination: Cartesian3.fromDegrees(105, 26, 500000) })
  } catch (error) {
    viewer.destroy()
    throw error
  }
  return () => {
    if (!viewer.isDestroyed()) viewer.destroy()
  }
}
```

## 对照仓库

最小示例显示橙点。下方工作台案例则复用同一个 Viewer，通过 Primitive 画红色区域，再用 Entity 放置标签。尝试在案例源码中把 `81%` 改为地点名称，确认几何形状没有变化。

## 动手验证

<CaseGallery ids="1-1-1" />

[浏览全部案例](/cases) · [资料与版本](/resources)

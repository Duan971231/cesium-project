# npm、Vite 与 TypeScript

工程篇 · CesiumJS 1.144.0

想把第一课移到独立工程时，可以用 npm 安装 CesiumJS。以下以已有的 Vite + TypeScript 空项目为起点。无需引入地图插件。项目没有安装前端工具时，仍可先用[单文件方式](./start)。

## 1. 安装并复制运行资源

```sh
npm install cesium@1.144.0
```

将 `node_modules/cesium/Build/Cesium/` 下的 Assets、ThirdParty、Widgets、Workers 四个目录原样复制到 `public/cesium/`。更新版本时同步更新这四个目录。JavaScript 模块负责主程序，运行时还会单独加载图像、线程脚本和其他静态文件。

## 2. 配置资源根路径

在入口 HTML 的模块脚本之前设置全局路径。Vite 会把 %BASE_URL% 替换为应用基础路径。

```html
<div id="earth" style="height: 100vh"></div>
<script>
  window.CESIUM_BASE_URL = '%BASE_URL%cesium/'
</script>
<script type="module" src="/src/main.ts"></script>
```

## 3. 编写 src/main.ts

```ts
import 'cesium/Build/Cesium/Widgets/widgets.css'
import { Cartesian3, Color, Viewer } from 'cesium'

const root = document.getElementById('earth')
if (!root) throw new Error('缺少地图容器')
const viewer = new Viewer(root, {
  baseLayerPicker: false,
  baseLayer: false,
  geocoder: false,
})
const point = viewer.entities.add({
  position: Cartesian3.fromDegrees(120, 30),
  point: { color: Color.GOLD, pixelSize: 14 },
})
viewer.zoomTo(point).catch(console.error)
```

运行项目的开发脚本后检查控制台和静态资源。若发布到子目录后出现 404，核对请求路径是否包含部署前缀。CDN 和模块方式任选一种，避免同时加载两份引擎。

参考 [Vite 环境变量与 HTML 替换](https://vite.dev/guide/env-and-mode.html#html-constant-replacement)。

---

官方 API · [Viewer](https://cesium.com/learn/cesiumjs/ref-doc/Viewer.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

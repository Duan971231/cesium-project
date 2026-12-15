# 第一个三维地球

基础篇 · CesiumJS 1.144.0

第一次学习只需要认识三个对象。`Viewer` 创建可操作的地球，`Entity` 表示地点，`Camera` 决定你从哪里看它。完成本节后，你会看到蓝紫色地球和一个金色圆点。

## 先准备什么

使用支持 WebGL 的桌面浏览器和文本编辑器。CesiumJS 是浏览器端的 JavaScript 三维地理库。Cesium ion 提供数据托管、处理与在线服务。Cesium Native 是面向原生应用的 C++ 库。本课只用 CesiumJS，无需注册账号或下载任何项目。

## 一份完整的 HTML

将以下内容保存为 `index.html`，在编辑器的本地静态服务器中打开。首次运行需要联网加载指定版本的库与静态资源。若无法访问 CDN，可用 [npm 方式](./vite)。

<script setup>
import { withBase } from 'vitepress'
</script>

<a :href="withBase('/examples/earth.html')" target="_blank" rel="noopener">打开示例</a> · <a :href="withBase('/examples/earth.html')" download="index.html">下载 index.html</a>

<<< ../public/examples/earth.html{html}

## 逐步读代码

1. 页面给容器和所有父级设置高度，否则地球可能存在但画布高度为零。先加载样式和脚本，等容器存在后再创建 [Viewer](/api/Viewer)。
2. 隐藏底图选择器，并将底图设为 false。你看到的是椭球底色，没有道路或地名。后面会[自己添加影像](./imagery)。
3. `fromDegrees(120, 30, 0)` 表示东经 120°、北纬 30°、椭球高 0 米。金点的 14 是屏幕像素。
4. 相机位于同一经纬度上空 1200 万米。拖动旋转、滚轮缩放，留意地球与点的尺寸如何变化。

## 先做一次修改

把点的经度改为 135，相机仍保持 120。刷新后金点向东移动。再把直径改为 28，位置应保持不变。如果显示 `Cesium is not defined`，先检查脚本请求是否成功。若只有背景，检查容器高度和浏览器的 WebGL 错误。

## 后续示例怎样运行

每节从本页原始 HTML 重新开始。将 JavaScript 片段粘贴到注释处，保留 `Cesium` 和 `viewer`，不需要累积前一节的改动。包含 `await` 的示例会提供异步函数。API 页中省略命名空间的签名均属于 Cesium。

建议依次阅读 [地理基础](./gis) → [坐标](./coordinates) → [相机](./camera) → [绘图](./draw)。拿到一份文件想知道怎么打开，就从[数据篇](./formats)开始。

---

官方 API · [Viewer](https://cesium.com/learn/cesiumjs/ref-doc/Viewer.html) · [Entity](https://cesium.com/learn/cesiumjs/ref-doc/Entity.html) · [Camera](https://cesium.com/learn/cesiumjs/ref-doc/Camera.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

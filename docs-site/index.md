---
layout: home
hero:
  name: 山海集
  text: Cesium 中文学习手册
  tagline: 从一份 HTML 创建地球，学会读空间数据、查参数、写自己的地图。
  actions:
    - { theme: brand, text: 学习文档, link: /guide/intro }
    - { theme: alt, text: API 速查, link: /api/reference }
    - { theme: alt, text: 案例中心, link: /cases }
features:
  - { title: 01 · 基础篇, details: 不装框架，用浏览器创建第一个三维地球。, link: /guide/start }
  - {
      title: 02 · 进阶篇,
      details: 从静态标记到随时间移动的对象，学习交互与数据源。,
      link: /guide/events,
    }
  - { title: 03 · 高级篇, details: 理解几何、外观、着色器和空间计算。, link: /guide/primitive }
  - {
      title: 04 · 数据篇,
      details: 拆开 GeoJSON、GeoTIFF、GLB 与瓦片文件，读懂其中的信息。,
      link: /guide/formats,
    }
  - { title: 05 · 原理篇, details: 跟踪坐标变换、深度遮挡和细节层级。, link: /guide/render }
  - {
      title: 06 · 工程篇,
      details: 把独立示例接入 Vite、TypeScript 和 Vue，管理资源。,
      link: /guide/vite,
    }
---

## 精选案例

<CaseGallery ids="2-3-7 4-1-3 5-2-11" />

想自由叠加图层？<WorkbenchLink /> · [查看全部案例](/cases)

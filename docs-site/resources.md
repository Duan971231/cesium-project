# 资源导航

## 版本与查阅顺序

学习手册采用 CesiumJS 1.144.0。先用[独立 HTML](/guide/start)运行示例，再按任务查 [API 参数](/api/reference) 或[认识空间数据](/guide/formats)。在线教程可能使用其他版本。

- [CesiumJS 1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144) · 跟踪实现和阅读注释。
- [CesiumJS API 索引](https://cesium.com/learn/cesiumjs/ref-doc/) · 按类名查参数和返回值。
- [官方入门教程](https://cesium.com/learn/cesiumjs-learn/cesiumjs-quickstart/) · 对照最小地球的初始化过程。
- [Sandcastle](https://sandcastle.cesium.com/) · 将问题简化为独立场景。
- [中文学习笔记与示例](https://github.com/YanzheZhang/Cesium.HPUZYZ.Demo) · 参考基础、工具与原理的分类，旧示例的接口以本地版本为准。

## 案例中心 · 本地源码速查

| 要找的内容         | 仓库位置                                              |
| ------------------ | ----------------------------------------------------- |
| 地球初始化         | `src/composables/useCesiumViewer.ts`                  |
| 案例编号和加载入口 | `src/modules/cesium-demos/demoCatalog.ts`             |
| 场景资源管理       | `src/modules/cesium-demos/common/demoScope.ts`        |
| 风场与云层设计     | `docs/wind-rendering.md`、`docs/volumetric-clouds.md` |
| 本地示例数据       | `public/demos/`                                       |

[从第一篇开始](./guide/start) · [按案例查解析](./cases)

# 从 Entity 到 Primitive

进阶篇 · CesiumJS 1.144.0

先用 Entity 描述一个可编辑对象，再看一批固定几何如何组织。切换到 Primitive 前，先确认耗时是否来自大量对象更新。

## 四个角色

| 角色             | 盒子示例中的问题                   |
| ---------------- | ---------------------------------- |
| Geometry         | 顶点在哪，哪些顶点组成三角形？     |
| GeometryInstance | 盒子放在哪里，拾取时返回哪个 id？  |
| Appearance       | 着色时需要法线、颜色还是纹理坐标？ |
| Primitive        | 哪些实例一起交给场景管理？         |

## 追踪一段真实实现

打开 `1_基础/1_1_1DefaultSettings.ts`。多边形顶点交给 PolygonGeometry，实例用颜色属性保存红色，外观由 PerInstanceColorAppearance 提供。文字仍用 Entity，便于单独修改。

## 练习

分别运行盒子和贴地线。贴地线需要与地表贴合的几何和渲染路径。普通线只在端点赋地形高，中间仍可能穿山。批处理时把频繁变化的对象单独分组，记录更新一条线时需要重建的范围。

## 动手验证

<CaseGallery ids="2-4-1 2-4-2 2-4-10" />

[浏览全部案例](/cases) · [资料与版本](/resources)

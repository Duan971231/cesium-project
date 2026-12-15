# 3D Tiles

数据篇

3D Tiles 用一棵树描述分块、分级的三维内容。`tileset.json` 说明每块在哪、何时需要更细的内容、真实数据文件在哪。只交付清单通常看不到模型。

## 拆开一个入口文件

```json
{
  "asset": { "version": "1.1" },
  "geometricError": 100,
  "root": {
    "boundingVolume": { "sphere": [6378137, 0, 0, 80] },
    "geometricError": 0,
    "refine": "REPLACE",
    "content": { "uri": "block.glb" }
  }
}
```

这是结构示例，仍需与包围球位置一致的 block.glb。球心在世界坐标的 X 轴上，半径为 80 米。根节点没有 children，继续放大也没有下一层。局部建模的内容一般还需要正确的 transform。

## 四个判断

- boundingVolume 可以是 sphere、box 或 region。region 的经纬范围用弧度，高度用米。
- geometricError 是几何误差，单位米。引擎结合相机估算[屏幕误差](./lod)。
- REPLACE 用更细内容替换父级，ADD 在父级之上继续添加。
- content.uri 按清单位置解析，可能指向其他瓦片集。迁移目录时保留引用关系。

## 1.0 与 1.1

旧数据常见 b3dm 批量模型、i3dm 实例模型、pnts 点云和 cmpt 复合容器。1.1 以 glTF 为主要内容格式，这几种旧容器已列为弃用。文件改后缀并不会完成格式转换。

参考 [OGC 3D Tiles](https://www.ogc.org/standards/3DTiles/) 与 [3D Tiles 1.1 规范](https://github.com/CesiumGS/3d-tiles/blob/main/specification/README.adoc)。

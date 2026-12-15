# Shapefile 与 TopoJSON

数据篇

同一批行政区有两种常见组织方式。Shapefile 把形状、索引和表格分开保存。TopoJSON 把共用的边界保存成弧段，再由多个区域引用。

## Shapefile 文件组

| 文件     | 内容                   | 丢失后的问题             |
| -------- | ---------------------- | ------------------------ |
| park.shp | 几何记录               | 没有形状                 |
| park.shx | 几何记录的偏移索引     | 部分软件打不开或需要重建 |
| park.dbf | 属性表，按记录顺序对应 | 无法正确还原业务字段     |
| park.prj | 坐标参考系描述         | 需另查来源               |
| park.cpg | 字符编码提示           | 中文可能乱码             |

交付时将同名配套文件一起压缩。不要只排序 DBF 表里的行，否则属性可能配错几何。一个图层通常只有一种形状类型。传统 DBF 字段名长度受限，长字段导出后要核对重名和截断。

## 识别 TopoJSON 1.0

```json
{
  "type": "Topology",
  "objects": {
    "road": { "type": "LineString", "arcs": [0] },
    "return": { "type": "LineString", "arcs": [-1] }
  },
  "arcs": [
    [
      [120, 30],
      [121, 31]
    ]
  ]
}
```

本例没有 transform，坐标直接存储。索引 0 取第一段，−1 表示反向取第 0 段。带量化变换时还要先累计弧段的增量，再乘 scale 并加 translate。不能把索引当经纬度。

## 转换练习

在 QGIS 中导入一组 Shapefile，确认源投影后另存为 WGS 84 的 GeoJSON。对比三条记录的中文、字段值和位置。CesiumJS 1.144 的 GeoJsonDataSource 可读取 TopoJSON；Shapefile 应先转换或交给兼容解析器。

参考 [GDAL Shapefile 驱动](https://gdal.org/en/stable/drivers/vector/shapefile.html)、[TopoJSON 1.0](https://github.com/topojson/topojson-specification) 和 [CesiumJS 数据源](https://cesium.com/learn/cesiumjs/ref-doc/GeoJsonDataSource.html)。

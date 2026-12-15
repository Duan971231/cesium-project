# WMS、WMTS、WFS、WCS

数据篇

服务协议说明如何请求数据，文件格式说明响应如何编码。例如 WFS 可以返回 GML，也可能支持 GeoJSON。判断服务用途时，先问自己要像素、对象还是原始数值。

| 服务与版本                                        | 常见请求    | 得到什么                 | 合适的问题             |
| ------------------------------------------------- | ----------- | ------------------------ | ---------------------- |
| [WMS 1.3.0](https://www.ogc.org/standards/wms/)   | GetMap      | 指定范围的地图图片       | 这片区域画出来是什么样 |
| [WMTS 1.0.0](https://www.ogc.org/standards/wmts/) | GetTile     | 指定矩阵、行、列的一块图 | 怎样高效浏览底图       |
| [WFS 2.0](https://www.ogc.org/standards/wfs/)     | GetFeature  | 带属性和几何的要素       | 哪些公园面积超过阈值   |
| [WCS 2.0](https://www.ogc.org/standards/wcs/)     | GetCoverage | 覆盖数据及其数值         | 某个范围内的高程是多少 |

## 第一次接入服务

把以下查询参数附在一个可用的 WMS 地址后，先读取能力文档。实际服务地址由数据提供方给出。

```text
?SERVICE=WMS&REQUEST=GetCapabilities&VERSION=1.3.0
```

找到目标图层的 Name、支持的 CRS、输出格式和覆盖范围。GetMap 还需要 LAYERS、STYLES、BBOX、WIDTH、HEIGHT 和 FORMAT。不能直接把展示标题当图层名。

## 为什么同一范围换版本就空白

WMS 1.3.0 的 BBOX 需要遵循坐标参考系的轴序。EPSG:4326 常为纬度、经度，CRS:84 则是经度、纬度。交换两个轴后可能请求到完全不同的地区。WMTS 则要核对 TileMatrixSet、TileMatrix 和行列范围。

## 练习

同一份 DEM 做成彩色地形图后可由 WMS 发布。需要计算平均高程时，应获取保留原值的覆盖数据。用图片 RGB 反推高程会受到分级、插值和颜色映射影响。

对照 [GDAL WMS 驱动](https://gdal.org/en/stable/drivers/raster/wms.html) 与 [CesiumJS 影像接口](https://cesium.com/learn/cesiumjs/ref-doc/WebMapServiceImageryProvider.html)。

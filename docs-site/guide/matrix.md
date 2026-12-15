# XYZ、TMS 与 MVT

数据篇

瓦片把大地图切成可独立获取的小块。z 表示层级，x 为列，y 为行。编号和内容要分开理解，同一套编号既可能返回图片，也可能返回编码后的矢量对象。

## 手算行号

常见 Web Mercator XYZ 在第 0 级是一张世界图，第 z 级每边有 2 的 z 次方块。原点在左上，向东列号增加，向南行号增加。传统 TMS 使用左下原点。切片矩阵相同且只有行方向相反时：

```text
反向行号 = 该级矩阵总行数 - 1 - 原行号
```

例如第 3 级共 8 行，XYZ 的第 2 行对应反向编号 5。若矩阵集采用别的投影或层级定义，先查实际 matrixHeight，不要套用 2 的 z 次方。

## 如何识别 MVT 2.1

PNG 或 JPEG 已把道路和地名画成像素。Mapbox Vector Tile 用 Protocol Buffers 编码图层、要素、标签索引和几何指令。瓦片内部坐标对应自己的 extent，常见为 4096。它不是屏幕分辨率，也不是经纬度。需要解码、样式和绘制流程才能得到画面。

## 排查

手动请求一块瓦片，确认响应类型和压缩编码。上下颠倒检查行号；整体偏离检查投影和基准；文字样式缺失检查矢量渲染器。图片模板可用 [UrlTemplateImageryProvider](/api/UrlTemplateImageryProvider)，不要把 MVT 二进制地址直接当图片。

参考 [Mapbox Vector Tile 2.1](https://github.com/mapbox/vector-tile-spec)、[GDAL MVT 驱动](https://gdal.org/en/stable/drivers/vector/mvt.html) 和 [OGC 瓦片矩阵集 2.0](https://docs.ogc.org/is/17-083r4/17-083r4.html)。

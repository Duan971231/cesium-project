# KML、KMZ 与 GML

数据篇

KML 用 XML 描述地理标记和显示方式。KMZ 把 KML 及其相关资源装在 ZIP 容器里。GML 也基于 XML，通常要结合具体应用的模式定义理解字段。

## 写一个 KML 2.2 文件

```xml
<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Placemark>
    <name>观测站</name>
    <Point>
      <altitudeMode>absolute</altitudeMode>
      <coordinates>120,30,100</coordinates>
    </Point>
  </Placemark>
</kml>
```

Placemark 把名称和几何组织起来。坐标内部用逗号分隔经度、纬度、高度，多个位置之间用空白分隔。absolute 是相对海平面的高度语义，和 GeoJSON 的椭球高不能直接等同。贴地模式下输入高度可能不会生效。

## 打开 KMZ 时看什么

查看压缩包内的主 KML，常见名称为 doc.kml。检查图标和模型的相对路径与大小写。图标消失但点存在时，先核对图片是否一并打包。保留整个资源目录关系。

## GML 的轴序

在 GML 3.2 中先查 srsName、维度和应用模式，再解读 pos 或 posList。不同坐标参考系的轴序可能不同，不要机械复制 KML 的经度在前规则。接到 WFS 返回的 GML 时，确认服务版本与输出格式后再转换。

参考 [OGC KML](https://www.ogc.org/standards/kml/)、[OGC GML](https://www.ogc.org/standards/gml/) 和 [GDAL KML 驱动](https://gdal.org/en/stable/drivers/vector/kml.html)。

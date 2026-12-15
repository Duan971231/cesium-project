# GeoJSON

数据篇

GeoJSON 用 JSON 表达地理对象。以下按 [RFC 7946（2016）](https://www.rfc-editor.org/rfc/rfc7946) 说明。用文本编辑器就能读写，适合交换中小规模点线面与属性。

## 先读一个位置

`[120.01, 30.01]` 是东经 120.01°、北纬 30.01°。规范使用 WGS 84，经度在前，单位是十进制度。可选第三项是相对于 WGS 84 椭球的高度，单位米。不要把投影坐标直接改后缀，也不要约定第四项就是时间。

## Geometry、Feature、FeatureCollection

Geometry 只描述形状。给形状加上业务信息，就得到 Feature。把多条 Feature 放入 features 数组，就得到 FeatureCollection。最外层也允许只有单个 Geometry 或 Feature。

| 字段        | 所在对象           | 含义                          |
| ----------- | ------------------ | ----------------------------- |
| type        | 每一级             | 区分结构，拼写和大小写须准确  |
| coordinates | 普通几何           | 按几何类型嵌套位置数组        |
| geometries  | GeometryCollection | 一组几何对象                  |
| geometry    | Feature            | 几何对象，未知位置时可为 null |
| properties  | Feature            | 属性对象，也可为 null         |
| id          | Feature            | 可选的字符串或数字标识        |
| features    | FeatureCollection  | 要素数组，可为空              |

## 七种几何怎样读

用 P 代表一个位置，L 代表位置数组，R 代表闭合环。

| 类型               | 结构                           | 例子               |
| ------------------ | ------------------------------ | ------------------ |
| Point              | P                              | 一扇门             |
| MultiPoint         | 多个 P 组成的数组              | 同一设施的多个入口 |
| LineString         | L，至少两个位置                | 一条步道           |
| MultiLineString    | 多个 L                         | 不相连的路段       |
| Polygon            | 多个 R，首个为外环，其后为孔洞 | 带湖的公园         |
| MultiPolygon       | 多个 Polygon 的坐标数组        | 分离的岛屿         |
| GeometryCollection | geometries 数组                | 不同类型的几何组合 |

一个环至少四个位置，首尾相同。按右手规则写外环逆时针、孔洞顺时针。两个分开的地块应用 MultiPolygon。把第二块写成外环后的另一个环，会让读者把它理解成孔洞。

## 可保存的完整文件

把这段内容保存为 UTF-8 编码的 `park.geojson`。先找 A 的坐标，再检查 B 从哪里开始，最后数一数 C 的环。

<script setup>
import { withBase } from 'vitepress'
</script>

<a :href="withBase('/examples/park.geojson')" download="park.geojson">下载 park.geojson</a>

<<< ../public/examples/park.geojson{json}

A 与 B 的起点重合。C 有两个环，一个是边界，一个是内湖。湖是被排除的区域，没有独立属性。若还要为湖记录水深，应另加一条面要素。

## 不开地图也能检查

把文件与任意 HTML 放在同一目录，通过本地 HTTP 服务打开页面。在浏览器控制台执行以下代码，核对三条记录。也可以用 QGIS 打开文件，对照属性表和图形。

```js
fetch('./park.geojson')
  .then((response) => {
    if (!response.ok) throw new Error(String(response.status))
    return response.json()
  })
  .then((data) => {
    if (data.type !== 'FeatureCollection' || !Array.isArray(data.features)) {
      throw new Error('需要要素集合')
    }
    console.table(
      data.features.map((f) => ({
        id: f.id,
        name: f.properties?.name,
        shape: f.geometry?.type,
      })),
    )
  })
  .catch(console.error)
```

这一步只检查外层结构。仍需检查数值是否有限、纬度是否越界、环是否闭合和自相交。跨越换日线的几何建议在换日线处分段。

## 在 CesiumJS 中读取

```js
Cesium.GeoJsonDataSource.load('./park.geojson', { strokeWidth: 3 })
  .then((layer) => viewer.dataSources.add(layer))
  .then((layer) => viewer.zoomTo(layer))
  .catch(console.error)
```

本段使用[第一课](./start)的 viewer。样式配置见 [GeoJsonDataSource](/api/GeoJsonDataSource)。如果转为 [Shapefile](./vector)，需按几何类型拆分，并检查字段长度和编码。

交叉参考 [GeoJSON 规范入口](https://geojson.org/) 和 [GDAL GeoJSON 驱动](https://gdal.org/en/stable/drivers/vector/geojson.html)。

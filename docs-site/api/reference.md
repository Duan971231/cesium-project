# API 速查

CesiumJS 1.144.0 · [按任务查找](#我想做什么) · [枚举与单位](./enums)

## 按类名查找

<SectionIndex section="api" />

## 如何读方法签名

用任务定位入口。签名中的问号表示可省略，`result` 是接收运算结果的对象，签名没写问号时必须提供。`Promise` 表示结果稍后返回，使用 await 或 then 读取，并处理失败。

## 我想做什么

| 任务                   | 查这些对象                                                                                                                                   | 练习                           |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| 初始化或关闭控件       | [Viewer](./Viewer)、[CesiumWidget](./CesiumWidget)                                                                                           | [独立 HTML](/guide/start)      |
| 控制视角、读取鼠标位置 | [Camera](./Camera)、[Globe](./Globe)、[Scene](./Scene)                                                                                       | [拾取](/guide/events)          |
| 经纬度和世界坐标互转   | [Cartesian3](./Cartesian3)、[Cartographic](./Cartographic)、[Math](./Math)                                                                   | [坐标转换](/guide/coordinates) |
| 换底图或查询高程       | [ImageryLayer](./ImageryLayer)、[UrlTemplateImageryProvider](./UrlTemplateImageryProvider)、[CesiumTerrainProvider](./CesiumTerrainProvider) | [影像](/guide/imagery)         |
| 标点、画线、填色       | [Entity](./Entity)、[PointGraphics](./PointGraphics)、[PolylineGraphics](./PolylineGraphics)、[PolygonGraphics](./PolygonGraphics)           | [绘图](/guide/draw)            |
| 图标与文字             | [BillboardGraphics](./BillboardGraphics)、[LabelGraphics](./LabelGraphics)、[Color](./Color)                                                 | [样式](/guide/material)        |
| 轨迹与时间             | [Clock](./Clock)、[JulianDate](./JulianDate)、[Event](./Event)                                                                               | [属性插值](/guide/time)        |
| 放置三维资源           | [ModelGraphics](./ModelGraphics)、[Cesium3DTileset](./Cesium3DTileset)、[Transforms](./Transforms)                                           | [模型](/guide/models)          |
| 加载矢量数据           | [GeoJsonDataSource](./GeoJsonDataSource)、[Resource](./Resource)                                                                             | [读 GeoJSON](/guide/geojson)   |
| 批量绘制               | [Primitive](./Primitive)                                                                                                                     | [几何实例](/guide/primitive)   |

## 如何核对版本

本手册按 cesium 1.144.0 的公开类型声明和对应源码编写。各页官方 API 链接可能随最新版更新。遇到差异时查 [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages) 和本地安装包的 Source/Cesium.d.ts。速查页选录常用接口，默认配置不等于业务推荐值。

[查看枚举与计量单位](./enums)

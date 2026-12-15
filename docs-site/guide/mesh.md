# Quantized Mesh 与高度图

数据篇

高度图用规则行列保存高程。Quantized Mesh 用三角形网格记录地表。前者容易按行列取值，后者可以在变化剧烈处放更多顶点。

## 先看 layer.json

| 字段               | 读取目的                               |
| ------------------ | -------------------------------------- |
| format             | 区分高度图或 quantized-mesh-1.0 等编码 |
| tiles              | 瓦片相对地址模板                       |
| projection、scheme | 投影和编号规则                         |
| available          | 已提供的层级与瓦片范围                 |
| extensions         | 法线、水域掩膜等附加能力               |

## 二进制里有什么

Quantized Mesh 1.0 的头部包含瓦片中心、高度范围与包围信息。解码后的 u、v、高度处在 0 至 32767 的量化区间。后续三角形索引把顶点连成面，边界索引帮助处理相邻瓦片接缝。

例如瓦片最低点 100 米、最高点 500 米，已解码高度值 h 对应约 `100 + 400 × h / 32767` 米。h 为 0 对应最低点，32767 对应最高点。磁盘上的差分编码值必须先解码。

## 识别错误

下载到一个 .terrain 文件不代表已知格式。先看服务清单、响应编码和扩展。若只在特定层级缺块，核对 available 与行号方向。若画面能显示但采样失败，检查服务是否提供精细层级可用性信息。

参考 [Quantized Mesh 1.0](https://github.com/CesiumGS/quantized-mesh) 与 [CesiumJS 1.144 地形解析实现](https://github.com/CesiumGS/cesium/blob/1.144/packages/engine/Source/Core/CesiumTerrainProvider.js)。

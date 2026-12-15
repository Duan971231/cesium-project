# 点云 LAS、LAZ 与 PLY

数据篇

点云记录一批离散采样点。每个点都有位置，也可能带颜色、强度、分类、回波序号或采集时间。两个相邻点之间默认没有三角形连接关系。

## LAS 与 LAZ

LAS 1.4 的头部记录点格式、点数量、坐标比例、偏移和包围范围等信息。点记录中有哪些字段取决于点格式。LAZ 是对 LAS 数据的无损压缩表示，不能只改后缀就按未压缩数据读取。

| 检查项         | 作用                                             |
| -------------- | ------------------------------------------------ |
| scale、offset  | 将存储整数恢复为源坐标                           |
| CRS 与单位     | 区分地理坐标、投影坐标和局部坐标                 |
| classification | 辨别经分类的地面、植被或建筑，需核对是否真的分类 |
| intensity      | 回波强度，与可见光亮度含义不同                   |

X 的存储整数若为 1250，比例 0.01，偏移 500000，则真实 X 为 500012.5。此处还不能判断单位是米还是英尺，要看坐标说明。

## 读一份 PLY 1.0

```text
ply
format ascii 1.0
element vertex 2
property float x
property float y
property float z
end_header
0 0 0
1 0 0
```

头部声明两条顶点记录，每条有三个浮点值。此文件没有面，也没有声明地理位置。PLY 还可以包含面、法线和颜色。二进制 PLY 需先看字节序，不能把头部之后都当作文本。

## 如何放到地球上

先取少量点检查坐标与高程，再决定是否需要局部到世界的变换。大规模数据通常先转成可分层请求的 3D Tiles。高程整体错位时先核查垂直基准与偏移，不要逐点试加一个常数。

参考 [ASPRS LAS 1.4 R14](https://www.asprs.org/wp-content/uploads/2019/03/LAS_1_4_r14.pdf)、[PDAL LAS 读取器](https://pdal.io/en/stable/stages/readers.las.html) 和 [美国国会图书馆 PLY 格式说明](https://wwws.loc.gov/preservation/digital/formats/fdd/fdd000501.shtml)。

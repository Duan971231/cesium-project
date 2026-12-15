# 模型与局部坐标

进阶篇 · CesiumJS 1.144.0

模型消失时，先在锚点画一个点。点也看不见就查坐标与相机；点可见再检查模型路径、尺寸与朝向。

## 模型怎样落到地球上

模型文件通常以局部原点建模。选定锚点后，建立东、北、天三个局部轴。把顶点先放缩、再旋转、最后变换到地心坐标。若直接缩放世界坐标的平移部分，模型可能离开地表。

```ts
import { Cartesian3, Transforms } from 'cesium'

const origin = Cartesian3.fromDegrees(105, 26, 120)
const eastNorthUp = Transforms.eastNorthUpToFixedFrame(origin)
```

这里的 120 是椭球高。局部轴与模型文件的前向轴未必一致，先用一份方向已知的模型校准，再批量放置。

## 检查资源

glTF 可能引用外部纹理或二进制文件。请求成功但看不到模型时，展开网络面板继续检查相对路径。对比单个和批量案例，记录首次可见时间。点击节点时先确认拾取结果存在，再读取节点属性。

## 动手验证

<CaseGallery ids="2-5-1 2-5-2 2-5-5" />

[浏览全部案例](/cases) · [资料与版本](/resources)

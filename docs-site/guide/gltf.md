# glTF、GLB 与模型交换

数据篇

glTF 2.0 组织三维场景、几何、材质和动画。`.gltf` 通常是 JSON 清单，顶点和图片可以存放在外部文件，也能通过数据 URI 内嵌。`.glb` 用二进制容器打包 JSON 和可选二进制块。即使收到单个 GLB，也要检查是否仍引用外部资源。

## 按引用链读清单

| 键                          | 它回答的问题                   |
| --------------------------- | ------------------------------ |
| asset.version               | 采用哪个版本                   |
| scene、scenes               | 默认显示哪一组根节点           |
| nodes                       | 物体层级、变换和网格索引       |
| meshes、primitives          | 每组图元用哪些属性、索引和材质 |
| accessors                   | 元素数量、类型、分量格式       |
| bufferViews、buffers        | 原始字节放在哪里               |
| materials、textures、images | 外观及图片引用                 |

## 手算一组三角形

如果 POSITION 的 accessor 为 count 3、type VEC3、componentType 5126，说明有三个三维顶点，每个分量是四字节浮点数。紧密排列需要 3 × 3 × 4 = 36 字节。若存在 byteStride、偏移或压缩扩展，还需按相应规则定位。

## OBJ、FBX 与 GLB 如何区分

OBJ 常用文本中的 v 表示顶点、f 表示面，外观可能另附 MTL 和贴图。FBX 常作为建模软件之间的场景交换文件。将这些资源用于 CesiumJS 的 glTF 加载流程前，先导出为 glTF 2.0，并检查单位、朝向、贴图和动画。glTF 的线性单位为米，模型局部原点本身不包含地球经纬度。

## 检查模型

先在支持 glTF 的查看器里核对边界和方向，再用[模型放置练习](./models)验证地理位置。模型出现但全白时，先查图片路径与材质，再查光照。

参考 [Khronos glTF 2.0 规范](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)、[glTF 技术入口](https://www.khronos.org/gltf/) 和 [Autodesk 2024 FBX 导出选项](https://help.autodesk.com/cloudhelp/2024/ENU/3DSMax-Interoperability/files/GUID-94C10F56-EE1D-45E1-9858-7AA9E99CE25D.htm)。

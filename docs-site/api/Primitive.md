# Primitive

实体与图形 · CesiumJS 1.144.0

`new Cesium.Primitive(options?)` 把几何实例与外观交给场景。显示之前需要准备几何和匹配的外观。完整可运行片段见[几何与外观](/guide/primitive)。

## 常用构造选项

| 名称                     | 类型                    | 默认     | 作用                   |
| ------------------------ | ----------------------- | -------- | ---------------------- |
| geometryInstances        | GeometryInstance 或数组 | 无       | 要绘制的对象           |
| appearance               | Appearance              | 无       | 正常绘制的外观         |
| depthFailAppearance      | Appearance              | 无       | 未通过深度测试时的外观 |
| show                     | boolean                 | true     | 显示                   |
| modelMatrix              | Matrix4                 | IDENTITY | 模型到世界变换         |
| vertexCacheOptimize      | boolean                 | false    | 优化顶点缓存           |
| interleave               | boolean                 | false    | 交错组织顶点           |
| compressVertices         | boolean                 | true     | 压缩顶点               |
| releaseGeometryInstances | boolean                 | true     | 处理后可释放输入引用   |
| allowPicking             | boolean                 | true     | 允许拾取               |
| cull                     | boolean                 | true     | 裁剪视野外的对象       |
| asynchronous             | boolean                 | true     | 异步构建               |
| debugShowBoundingVolume  | boolean                 | false    | 显示包围体             |
| shadows                  | ShadowMode              | DISABLED | 阴影行为               |

## 使用限制

加入 `viewer.scene.primitives` 后等待 ready。按实例 id 调用 `getGeometryInstanceAttributes(id)` 可取得可更新属性。更新前需完成首次场景更新。不要指望修改原 geometryInstances 数组会重建已上传的几何。默认集合移除对象时也会销毁它，避免重复释放。

---

官方 API · [Primitive](https://cesium.com/learn/cesiumjs/ref-doc/Primitive.html) · [GeometryInstance](https://cesium.com/learn/cesiumjs/ref-doc/GeometryInstance.html) · [Appearance](https://cesium.com/learn/cesiumjs/ref-doc/Appearance.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

# Color

核心对象 · CesiumJS 1.144.0

`new Cesium.Color(red?, green?, blue?, alpha?)`

四个浮点分量通常使用 0 到 1。构造器省略时四项均为 1，得到不透明白色。

## 参数与成员

| 名称                      | 类型或输入    | 默认值或要求 | 含义或返回值         |
| ------------------------- | ------------- | ------------ | -------------------- |
| red、green、blue          | number        | 各 1         | 红绿蓝               |
| alpha                     | number        | 1            | 0 全透明，1 不透明   |
| fromBytes(r,g,b,a)        | number        | 各 255       | 从字节构造           |
| withAlpha(alpha, result?) | number、Color | 新建结果     | 返回指定透明度的颜色 |

## 最小示例

```js
const blue = Cesium.Color.fromBytes(0, 128, 255, 255)
console.log(blue.withAlpha(0.5).toCssColorString())
```

fromCssColorString 可以解析 CSS 颜色，无法解析时检查 undefined。内置颜色常量不要直接写入分量。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [Color](https://cesium.com/learn/cesiumjs/ref-doc/Color.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

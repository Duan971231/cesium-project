# Cartesian2

坐标与数学 · CesiumJS 1.144.0

`new Cesium.Cartesian2(x?, y?)`

表示两个数。可描述屏幕位置或偏移，单位取决于调用方。

## 参数与成员

| 名称                 | 类型或输入      | 默认值或要求 | 含义或返回值     |
| -------------------- | --------------- | ------------ | ---------------- |
| x、y                 | number          | 各 0         | 两个分量         |
| distance(a,b)        | 两个 Cartesian2 | 必填         | 欧氏距离，number |
| clone(value,result?) | Cartesian2      | 可复用结果   | 复制向量         |

## 最小示例

```js
const a = new Cesium.Cartesian2(3, 4)
console.log(Cesium.Cartesian2.distance(a, Cesium.Cartesian2.ZERO))
```

结果为 5。屏幕事件通常以画布左上角为原点，文档页滚动坐标不能直接传给拾取接口。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [Cartesian2](https://cesium.com/learn/cesiumjs/ref-doc/Cartesian2.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

# Cartesian4

坐标与数学 · CesiumJS 1.144.0

`new Cesium.Cartesian4(x?, y?, z?, w?)`

用于四分量运算。齐次坐标中常用 w=1 表示点、w=0 表示方向。

## 参数与成员

| 名称            | 类型或输入      | 默认值或要求 | 含义或返回值     |
| --------------- | --------------- | ------------ | ---------------- |
| x、y、z、w      | number          | 各 0         | 没有自动补 1     |
| dot(left,right) | 两个 Cartesian4 | 必填         | 四个对应乘积之和 |

## 最小示例

```js
const p = new Cesium.Cartesian4(1, 2, 3, 1)
console.log(Cesium.Cartesian4.dot(p, p))
```

结果为 15。进行透视除法前检查 w 是否接近零。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [Cartesian4](https://cesium.com/learn/cesiumjs/ref-doc/Cartesian4.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

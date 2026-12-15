# Rectangle

坐标与数学 · CesiumJS 1.144.0

`new Cesium.Rectangle(west?, south?, east?, north?)`

用四个角度界定地理范围。构造器接收弧度，fromDegrees 接收度。

## 参数与成员

| 名称                             | 类型或输入   | 默认值或要求 | 含义或返回值 |
| -------------------------------- | ------------ | ------------ | ------------ |
| west、east                       | number       | 各 0         | 东西边界     |
| south、north                     | number       | 各 0         | 南北边界     |
| contains(rectangle,cartographic) | 范围、地理点 | 必填         | 返回 boolean |

## 最小示例

```js
const area = Cesium.Rectangle.fromDegrees(115, 25, 125, 35)
console.log(Cesium.Rectangle.contains(area, Cesium.Cartographic.fromDegrees(120, 30)))
```

输出 true。跨越 180° 经线时东界数值可小于西界，不能一律按最小最大值重排。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [Rectangle](https://cesium.com/learn/cesiumjs/ref-doc/Rectangle.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

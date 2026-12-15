# JulianDate

核心对象 · CesiumJS 1.144.0

`new Cesium.JulianDate(julianDayNumber?, secondsOfDay?, timeStandard?)`

表示一个时刻。构造参数按给定时间标准解释，内部用原子时表示。实际开发优先解析带时区的时间文本。

## 参数与成员

| 名称                              | 类型或输入       | 默认值或要求 | 含义或返回值   |
| --------------------------------- | ---------------- | ------------ | -------------- |
| julianDayNumber                   | number           | 0            | 儒略日         |
| secondsOfDay                      | number           | 0            | 日内秒数       |
| timeStandard                      | TimeStandard     | UTC          | 输入时标       |
| addSeconds(date, seconds, result) | 日期、数值、日期 | 三者必填     | 写入并返回结果 |

## 最小示例

```js
const t0 = Cesium.JulianDate.fromIso8601('2025-01-01T00:00:00Z')
const t1 = Cesium.JulianDate.addSeconds(t0, 90, new Cesium.JulianDate())
console.log(Cesium.JulianDate.secondsDifference(t1, t0))
```

结果为 90。交换两个时间就得到 −90。now() 获取当前时间，toIso8601(time) 转回文本。无效 ISO 时间可能抛出异常。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [JulianDate](https://cesium.com/learn/cesiumjs/ref-doc/JulianDate.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

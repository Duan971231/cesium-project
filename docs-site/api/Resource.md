# Resource

核心对象 · CesiumJS 1.144.0

`new Cesium.Resource(options)`

封装 URL、查询参数和请求配置。首参可直接传 URL 字符串，或传含 url 的对象。

## 参数与成员

| 名称            | 类型或输入 | 默认值或要求 | 含义或返回值                |
| --------------- | ---------- | ------------ | --------------------------- |
| url             | string     | 必填         | 请求地址                    |
| queryParameters | object     | 无附加参数   | 按键合并查询串              |
| headers         | object     | 无附加头     | HTTP 请求头                 |
| retryAttempts   | number     | 0            | 搭配 retryCallback 控制重试 |

## 最小示例

```js
const r = new Cesium.Resource({ url: './points.geojson', queryParameters: { page: 1 } })
console.log(r.getUrlComponent(true))
```

应看到 page=1。getUrlComponent() 默认不带查询串。若改用 fetchJson()，需提供真实文件并处理请求失败，受调度限制时可能没有返回 Promise。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [Resource](https://cesium.com/learn/cesiumjs/ref-doc/Resource.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

# Event

核心对象 · CesiumJS 1.144.0

`new Cesium.Event()`

在发布者和订阅者之间传递通知。它与浏览器的 DOM Event 属于不同接口。

## 参数与成员

| 名称                               | 类型或输入 | 默认值或要求 | 含义或返回值   |
| ---------------------------------- | ---------- | ------------ | -------------- |
| addEventListener(listener, scope?) | 函数、对象 | scope 可省   | 返回解绑函数   |
| raiseEvent(...args)                | 任意参数   | 可无参       | 同步通知监听者 |
| numberOfListeners                  | number     | 初始 0       | 当前订阅数量   |

## 最小示例

```js
const changed = new Cesium.Event()
const off = changed.addEventListener((value) => console.log(value))
changed.raiseEvent('第一次')
off()
changed.raiseEvent('第二次')
```

只打印第一次。若使用 removeEventListener(listener, scope)，要保留同一函数和上下文引用。

[示例运行环境](/guide/start) · [按任务查找](./reference)

---

官方 API · [Event](https://cesium.com/learn/cesiumjs/ref-doc/Event.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

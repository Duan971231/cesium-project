# CZML

数据篇

CZML 用 JSON 包描述对象随时间变化的状态。给路线画一条线，只能知道它经过哪里。给每个位置配上时刻，就能询问某一秒对象在哪里。

## 一分钟的移动点

保存为 `car.czml`。第一个包用 document 标识文档和版本，第二个包定义一个可绘制的点。

<script setup>
import { withBase } from 'vitepress'
</script>

<a :href="withBase('/examples/car.czml')" download="car.czml">下载 car.czml</a>

<<< ../public/examples/car.czml{json}

## 手动解读

| 字段                | 说明                                     |
| ------------------- | ---------------------------------------- |
| id                  | 同一对象使用稳定 id                      |
| clock.interval      | 起止时间用斜杠分开，Z 代表 UTC           |
| clock.currentTime   | 初始观察时刻                             |
| position.epoch      | 相对秒数的起点                           |
| cartographicDegrees | 此处每四个数为偏移秒、经度、纬度、椭球高 |
| color.rgba          | 四个 0 到 255 的整数                     |

样本 0 秒在东经 120°，60 秒到 120.1°。高度均为 1000 米。静态位置只写三个空间分量。若加 availability，实体只在指定区间有效。

## 播放

将文件放在[第一课](./start)页面旁边，用以下片段读取。数据源需要有时钟才能从文件恢复起点。

```js
async function play() {
  const data = await Cesium.CzmlDataSource.load('./car.czml')
  await viewer.dataSources.add(data)
  if (!data.clock) throw new Error('文件缺少时钟')
  viewer.clock.currentTime = data.clock.startTime.clone()
  viewer.clock.shouldAnimate = true
  viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(120.05, 30, 30000) })
}
play().catch(console.error)
```

看不到点时，先核对 currentTime、epoch 与采样区间是否重合。参考 [CzmlDataSource](https://cesium.com/learn/cesiumjs/ref-doc/CzmlDataSource.html) 与 [CesiumJS 1.144 的 CZML 1.x 解析器](https://github.com/CesiumGS/cesium/blob/1.144/packages/engine/Source/DataSources/CzmlDataSource.js)。

# 读懂第一段地图代码

打开[第一课的完整页面](./start)，先找到容器、创建地球和添加标记这三处。下面是可单独替换的片段，不要把它们重复追加到原页面。

## 第一步，给地球留出空间

```html
<div id="earth" style="height: 80vh"></div>
```

HTML 中的 div 是一个容器。id 是它在页面上的名字，必须唯一。CSS 决定大小，80vh 表示浏览器可见区域高度的 80%。如果容器高度为零，地球即使创建成功也看不见。

## 第二步，创建一个 Viewer

```js
const viewer = new Cesium.Viewer('earth', {
  baseLayerPicker: false,
  baseLayer: false,
  geocoder: false,
})
```

把它读成一句话：在名为 earth 的容器里创建一个地图查看器，保存到变量 viewer。

- `Cesium` 是页面载入 CesiumJS 脚本后提供的对象。`Viewer` 是其中一个类，`new` 根据类创建实例。
- 圆括号里是两个参数。第一个是容器名字，第二个是用花括号包起来的配置对象。
- 配置对象中，冒号左边是选项名，右边是值。`false` 是布尔值，不能写成带引号的字符串。
- 这里关闭底图选择器、默认底图和地址搜索。没有设置的选项采用[各自的默认值](/api/Viewer)。

## 第三步，添加一个点

```js
viewer.entities.add({
  position: Cesium.Cartesian3.fromDegrees(120, 30, 0),
  point: { pixelSize: 14, color: Cesium.Color.GOLD },
})
```

`viewer.entities` 是存放对象的集合。调用它的 `add` 方法添加一个对象。position 决定位置，point 决定这个位置画成什么样。经度 120、纬度 30 用度表示，高度 0 用米表示，圆点大小 14 用像素表示。

## 自测

把 pixelSize 从 14 改成 28，刷新后应当看到圆点变大，位置不动。再把经度从 120 改成 125，保持相机设置不变，你会看到点向东移动。若整页空白，按[排错顺序](./debug)先检查第一条报错。

接下来运行[完整 HTML](./start)，把这三部分连起来。

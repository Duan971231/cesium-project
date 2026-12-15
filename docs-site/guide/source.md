# 数据源与集合

进阶篇 · CesiumJS 1.144.0

数据源把一批相关对象放在同一个集合里。点击、显隐或删除整层时，就不用在所有实体中逐个找名字。

## 加载一条内存中的路线

```js
async function loadRoute() {
  const route = {
    type: 'Feature',
    properties: { name: '河岸步道', lengthKm: 2 },
    geometry: {
      type: 'LineString',
      coordinates: [
        [120, 30],
        [120.01, 30.01],
      ],
    },
  }
  const data = await Cesium.GeoJsonDataSource.load(route, {
    stroke: Cesium.Color.LIME,
    strokeWidth: 5,
  })
  if (viewer.isDestroyed()) return
  await viewer.dataSources.add(data)
  const line = data.entities.values[0]
  console.log(line?.properties?.getValue(viewer.clock.currentTime))
  await viewer.zoomTo(data)
}
loadRoute().catch(console.error)
```

## 为什么找不到刚加载的线

路线在 `data.entities`，第一课的金点在 `viewer.entities`。两者属于不同集合。`lengthKm` 是示例给出的业务属性，绘图库不会替你测量或验证它。把 `data.show = false` 加到定位之后，观察哪些对象消失。

自建一组标记用 CustomDataSource，文件中的点线面用 [GeoJSON](./geojson)，带时间的轨迹可用 [CZML](./czml)。移除整层可调用 `viewer.dataSources.remove(data, true)`，第二个参数要求在可销毁时一并释放。

---

官方 API · [DataSourceCollection](https://cesium.com/learn/cesiumjs/ref-doc/DataSourceCollection.html) · [CustomDataSource](https://cesium.com/learn/cesiumjs/ref-doc/CustomDataSource.html) · [GeoJsonDataSource](https://cesium.com/learn/cesiumjs/ref-doc/GeoJsonDataSource.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

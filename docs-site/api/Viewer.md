# Viewer

核心对象 · CesiumJS 1.144.0

`new Cesium.Viewer(container, options?)` 组合场景、数据源、时钟和界面。需要最小可运行页面，先复制[第一课](/guide/start)。

## 创建实例

| 参数      | 类型                      | 必填 | 默认               | 说明                                                   |
| --------- | ------------------------- | ---- | ------------------ | ------------------------------------------------------ |
| container | Element 或 string         | 是   | 无                 | 已挂载的容器元素或元素 id，找不到会抛出 DeveloperError |
| options   | Viewer.ConstructorOptions | 否   | 各项使用下表缺省值 | 用一个对象传入多个开关                                 |

```js
// 用这段替换第一课的 Viewer 初始化。同一容器只创建一个实例。
const viewer = new Cesium.Viewer('earth', {
  baseLayerPicker: false,
  baseLayer: false,
  geocoder: false,
  animation: false,
  shouldAnimate: true,
})
```

这段配置隐藏动画面板，同时让时钟运行。时间轴仍可见。判断时间是否变化要看 `clock.currentTime`。

## 构造选项

下表按 CesiumJS 1.144.0 整理。— 表示没有固定默认值或未提供该项。

| 参数                                     | 类型                                                 | 必填 | 默认值或省略行为                              | 作用                                       |
| ---------------------------------------- | ---------------------------------------------------- | ---- | --------------------------------------------- | ------------------------------------------ |
| `animation`                              | `boolean`                                            | 否   | `true`                                        | 动画面板                                   |
| `baseLayerPicker`                        | `boolean`                                            | 否   | `true`                                        | 底图和地形选择器                           |
| `fullscreenButton`                       | `boolean`                                            | 否   | `true`                                        | 全屏控件                                   |
| `vrButton`                               | `boolean`                                            | 否   | `false`                                       | VR 控件                                    |
| `geocoder`                               | `boolean\|IonGeocodeProviderType\|GeocoderService[]` | 否   | `IonGeocodeProviderType.DEFAULT`              | 地址搜索，false 关闭                       |
| `homeButton`                             | `boolean`                                            | 否   | `true`                                        | 返回初始视角                               |
| `infoBox`                                | `boolean`                                            | 否   | `true`                                        | 对象信息框                                 |
| `sceneModePicker`                        | `boolean`                                            | 否   | `true`                                        | 视图切换                                   |
| `selectionIndicator`                     | `boolean`                                            | 否   | `true`                                        | 选中指示器                                 |
| `timeline`                               | `boolean`                                            | 否   | `true`                                        | 时间轴                                     |
| `navigationHelpButton`                   | `boolean`                                            | 否   | `true`                                        | 导航帮助                                   |
| `navigationInstructionsInitiallyVisible` | `boolean`                                            | 否   | `true`                                        | 首次显示操作说明，也受已保存的使用状态影响 |
| `scene3DOnly`                            | `boolean`                                            | 否   | `false`                                       | 只为三维准备几何                           |
| `shouldAnimate`                          | `boolean`                                            | 否   | `false`                                       | 初始是否推进模拟时间                       |
| `clockViewModel`                         | `ClockViewModel`                                     | 否   | `new ClockViewModel(clock)`                   | 时钟的界面模型                             |
| `selectedImageryProviderViewModel`       | `ProviderViewModel`                                  | 否   | 首个可选项                                    | 选择器初始底图                             |
| `imageryProviderViewModels`              | `ProviderViewModel[]`                                | 否   | `createDefaultImageryProviderViewModels()`    | 候选底图                                   |
| `selectedTerrainProviderViewModel`       | `ProviderViewModel`                                  | 否   | 首个可选项                                    | 选择器初始地形                             |
| `terrainProviderViewModels`              | `ProviderViewModel[]`                                | 否   | `createDefaultTerrainProviderViewModels()`    | 候选地形                                   |
| `baseLayer`                              | `ImageryLayer\|false`                                | 否   | `ImageryLayer.fromWorldImagery()`             | 手动指定底图，false 关闭                   |
| `ellipsoid`                              | `Ellipsoid`                                          | 否   | `Ellipsoid.default`                           | 地球参考椭球                               |
| `terrainProvider`                        | `TerrainProvider`                                    | 否   | `new EllipsoidTerrainProvider()`              | 直接传地形提供者                           |
| `terrain`                                | `Terrain`                                            | 否   | —                                             | 异步地形包装对象                           |
| `skyBox`                                 | `SkyBox\|false`                                      | 否   | WGS84 时默认星空                              | 星空，false 还会移除日月                   |
| `skyAtmosphere`                          | `SkyAtmosphere\|false`                               | 否   | WGS84 时启用                                  | 天空大气                                   |
| `fullscreenElement`                      | `Element\|string`                                    | 否   | `document.body`                               | 进入全屏的元素                             |
| `useDefaultRenderLoop`                   | `boolean`                                            | 否   | `true`                                        | 自动调用渲染循环                           |
| `targetFrameRate`                        | `number`                                             | 否   | 随浏览器调度                                  | 目标帧率                                   |
| `showRenderLoopErrors`                   | `boolean`                                            | 否   | `true`                                        | 显示渲染错误                               |
| `useBrowserRecommendedResolution`        | `boolean`                                            | 否   | `true`                                        | 采用浏览器建议分辨率                       |
| `automaticallyTrackDataSourceClocks`     | `boolean`                                            | 否   | `true`                                        | 跟随新增数据源的时钟                       |
| `contextOptions`                         | `ContextOptions`                                     | 否   | —                                             | WebGL 上下文配置                           |
| `sceneMode`                              | `SceneMode`                                          | 否   | `SceneMode.SCENE3D`                           | 初始视图                                   |
| `mapProjection`                          | `MapProjection`                                      | 否   | `new GeographicProjection(options.ellipsoid)` | 平面视图投影                               |
| `globe`                                  | `Globe\|false`                                       | 否   | `new Globe(options.ellipsoid)`                | 地球实例，false 禁用                       |
| `orderIndependentTranslucency`           | `boolean`                                            | 否   | `true`                                        | 设备支持时启用顺序无关透明                 |
| `creditContainer`                        | `Element\|string`                                    | 否   | 控件底部                                      | 署名位置                                   |
| `creditViewport`                         | `Element\|string`                                    | 否   | 控件上方                                      | 署名弹层位置                               |
| `dataSources`                            | `DataSourceCollection`                               | 否   | `new DataSourceCollection()`                  | 外部传入时由调用方管理                     |
| `shadows`                                | `boolean`                                            | 否   | `false`                                       | 光源投影                                   |
| `terrainShadows`                         | `ShadowMode`                                         | 否   | `ShadowMode.RECEIVE_ONLY`                     | 地形投射与接收阴影                         |
| `mapMode2D`                              | `MapMode2D`                                          | 否   | `MapMode2D.INFINITE_SCROLL`                   | 二维旋转或循环平移                         |
| `projectionPicker`                       | `boolean`                                            | 否   | `false`                                       | 投影切换控件                               |
| `blurActiveElementOnCanvasFocus`         | `boolean`                                            | 否   | `true`                                        | 点击画布时让当前元素失焦                   |
| `requestRenderMode`                      | `boolean`                                            | 否   | `false`                                       | 按需渲染                                   |
| `maximumRenderTimeChange`                | `number`                                             | 否   | `0.0`                                         | 按需模式触发绘制的模拟时间差，秒           |
| `depthPlaneEllipsoidOffset`              | `number`                                             | 否   | `0.0`                                         | 深度平面偏移                               |
| `msaaSamples`                            | `number`                                             | 否   | `4`                                           | 多重采样数，1 禁用，受硬件限制             |

## 三组容易混用的参数

- 手动指定 `baseLayer` 时关闭 `baseLayerPicker`。选择器的候选项及初始选项需要选择器开启。关闭 globe 时不要添加底图。
- `terrain` 和 `terrainProvider` 二选一。前者处理异步加载，后者接收提供者实例。
- `requestRenderMode` 开启后，如自行修改场景却未触发绘制，可调用 `viewer.scene.requestRender()`。若时钟不断前进且阈值为 0，仍可能持续绘制。

## 常用属性

| 属性           | 类型                   | 能否替换引用 | 用途                   |
| -------------- | ---------------------- | ------------ | ---------------------- |
| scene          | Scene                  | 只读         | 获取场景               |
| camera         | Camera                 | 只读         | 移动或旋转相机         |
| canvas         | HTMLCanvasElement      | 只读         | 绑定画布事件           |
| clock          | Clock                  | 只读         | 设置时刻和倍率         |
| entities       | EntityCollection       | 只读         | 管理默认数据源中的实体 |
| dataSources    | DataSourceCollection   | 只读         | 加载一组数据           |
| imageryLayers  | ImageryLayerCollection | 只读         | 组织影像层             |
| selectedEntity | Entity 或 undefined    | 可写         | 改变选中对象           |
| trackedEntity  | Entity 或 undefined    | 可写         | 跟随移动目标           |

只读限制替换引用，仍可以调用对象的方法，例如 `viewer.entities.add(...)`。

## 常用方法与事件

| 方法                    | 参数和缺省行为                                          | 返回                                                 |
| ----------------------- | ------------------------------------------------------- | ---------------------------------------------------- |
| zoomTo(target, offset?) | 实体、集合或数据源等目标，偏移省略时自动取景            | Promise，成功为 true，取消或目标不可见时可能为 false |
| flyTo(target, options?) | 目标必填，可指定 duration 秒数、maximumHeight 和 offset | Promise，结果为布尔值                                |
| resize()                | 无参，手动调整尺寸                                      | void                                                 |
| render()                | 无参，手动绘制一帧                                      | void                                                 |
| isDestroyed()           | 无参                                                    | boolean                                              |
| destroy()               | 释放控件和内部资源                                      | 不再继续使用此实例                                   |

```js
const detach = viewer.selectedEntityChanged.addEventListener((entity) => {
  console.log(entity?.id ?? '没有选中对象')
})
// 页面离开时先执行 detach()，再执行 viewer.destroy()
```

需要较少控件时查看 [CesiumWidget](./CesiumWidget)。要飞到指定世界坐标则查 [Camera](./Camera)。

---

官方 API · [Viewer](https://cesium.com/learn/cesiumjs/ref-doc/Viewer.html) · [CesiumWidget](https://cesium.com/learn/cesiumjs/ref-doc/CesiumWidget.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

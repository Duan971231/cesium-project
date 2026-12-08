import * as Cesium from 'cesium'

/** 1-1-4 六边形 · 原文件 component/One/Cesium1_1_4.vue
 * 原组件创建带底图的 dCesiumMap。这里复用传入的地图，只释放网格。
 * 下方保留 typescript/hex-grid.ts 的算法和本例依赖的坐标、距离函数。
 * 原注释将部分跨度标为弧度。此算法实际按度计算，下面已校正单位。
 */
export default function start(viewer: Cesium.Viewer) {
  if (!viewer || viewer.isDestroyed()) throw new Error('需要有效的 Viewer')
  const grid = new BQHexGrid({
    viewer,
    sideLength: 5,
    range: new Cesium.Rectangle(-180, -90, 180, 90),
  })
  viewer.scene.requestRender()
  return () => grid.destroyed()
}

/** 网格方向,默认横向 */
enum BQHexGridDirection {
  VERTICAL = 'vertical',
  HORIZONTAL = 'horizontal',
}
enum BQHexGridCalculateMode {
  CENTER = 'center',
  RANGE = 'range',
}

interface BQHexGridCenterOptions {
  viewer: Cesium.Viewer
  sideLength: number // 网格最小边长，单位米
  calculateMode: BQHexGridCalculateMode // 计算模式,默认范围计算
  center: Cesium.Cartographic // 中心点经纬度
  width: number // 宽度,单位米
  height: number // 高度,单位米
  range?: Cesium.Rectangle // 经纬度范围
  zoomLevel?: number // 网格嵌套级别
  zoomLevelRule?: number[] // 网格嵌套级别规则
  GridHeightRule?: number[] // 网格高度规则
  direction?: BQHexGridDirection // 网格方向,默认横向
}
interface BQHexGridRangeOptions {
  viewer: Cesium.Viewer
  sideLength: number // 网格最小边长，单位米
  range: Cesium.Rectangle // 经纬度范围
  calculateMode?: BQHexGridCalculateMode // 计算模式,默认范围计算
  center?: Cesium.Cartographic // 中心点经纬度
  width?: number // 宽度,单位米
  height?: number // 高度,单位米
  zoomLevel?: number // 网格嵌套级别
  zoomLevelRule?: number[] // 网格嵌套级别规则
  GridHeightRule?: number[] // 网格高度规则
  direction?: BQHexGridDirection // 网格方向,默认横向
}

type BQHexGridOptions = BQHexGridCenterOptions | BQHexGridRangeOptions

/** 规则 */
const BQHextGridHeight = [0, 1000, 5000, 10000, 15000, 50000, 150000, 450000, 1500000] // 高度变化值
const BQHexZoomLevel = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] // 对应不同高度的显示级别

class BQHexGrid {
  viewer: Cesium.Viewer | undefined = undefined
  range: Cesium.Rectangle = new Cesium.Rectangle(-180, -90, 180, 90) // 总的需要显示的 经纬度范围
  sceneRange: Cesium.Rectangle = new Cesium.Rectangle(0, 0, 0, 0) // 用来记录相机上一次绘制的范围
  center: Cesium.Cartographic = new Cesium.Cartographic(0, 0) // 中心点经纬度, 度
  private sideLength: number = 20 // 网格最小边长，单位米

  private height: number = -1 // 当前相机高度
  private zoomLevel: number = -1 // 网格嵌套级别
  private zoomLonSpan: number = 0 // 当前层级下, 六边形边长对应的经度跨度,度
  private zoomLeft: number = 0 // 当前层级下, 六边形网格最左侧经度,度
  private zoomBottom: number = 0 // 当前层级下, 六边形网格最下侧纬度,度
  zoomLevelRule: number[] = BQHexZoomLevel // 网格嵌套级别规则
  GridHeightRule: number[] = BQHextGridHeight // 网格高度规则
  private lonStartIndex: number = -1 // 当前经度索引
  private latStartIndex: number = -1 // 当前维度索引
  private lonEndIndex: number = -1 // 当前经度结束索引
  private latEndIndex: number = -1 // 当前维度结束索引

  direction: BQHexGridDirection = BQHexGridDirection.HORIZONTAL // 网格方向,默认横向
  earthMode: boolean = true // 是否为2D平面模式, 地球模式为 false

  /**
   * 有两种计算方法,一种是给定一个范围来计算网格,
   * 另一种是给定一个中心点,然后给定长宽来计算
   * 默认以范围来计算
   */
  calculateMode: BQHexGridCalculateMode = BQHexGridCalculateMode.RANGE // 计算模式,默认范围计算

  lonList: number[] = [] // 用来存储六边形中心点的经度坐标
  latList: number[] = [] // 维度坐标

  private gridCollection: Cesium.PolylineCollection // 六边形网格集合

  constructor(options: BQHexGridOptions) {
    this.viewer = options.viewer
    this.gridCollection = this.viewer.scene.primitives.add(new Cesium.PolylineCollection())
    if (options !== undefined) {
      this.center = options.center || this.center
      this.sideLength = options.sideLength || this.sideLength
      this.direction = options.direction || this.direction
      this.zoomLevelRule = options.zoomLevelRule || this.zoomLevelRule
      this.GridHeightRule = options.GridHeightRule || this.GridHeightRule
      this.calculateMode = options.calculateMode || this.calculateMode
    }
    if (this.calculateMode === BQHexGridCalculateMode.RANGE) {
      this.range = options.range || this.range
      this.center = new Cesium.Cartographic(
        (this.range.west + this.range.east) / 2,
        (this.range.south + this.range.north) / 2,
      )
    } else if (this.calculateMode === BQHexGridCalculateMode.CENTER) {
      if (options.width !== undefined && options.height !== undefined) {
        // 计算范围
        const centerLon = this.center.longitude
        const centerLat = this.center.latitude
        const tempSpan = claclonSpanBylat(centerLat, options.width / 2)
        const west = centerLon - tempSpan
        const east = centerLon + tempSpan
        const latSpan = options.height / 2 / 111320
        this.range = new Cesium.Rectangle(west, centerLat - latSpan, east, centerLat + latSpan)
        // console.log('计算范围: ', this.range)
      }
    }

    // 初始化 相机事件
    this.viewer.scene.preRender.addEventListener(this.onScenePreRender)
  }

  /** 相机移动事件 */
  onScenePreRender = (scene: Cesium.Scene) => {
    // TODO 相机移动时,重新计算六边形网格
    const range = visibleRange(scene)
    if (!range) return
    // 判断当前范围是否需要重置
    const rangeChange = needRedrawByRange(range, this.sceneRange)
    // 判断当前范围内的网格,是否发生了变化,
    // 判断游侠,是否需要触发变更事件
    const height = scene.camera.positionCartographic.height
    let zoomChange = false
    if (this.height !== height || rangeChange) {
      // 高度变化了
      this.height = height
      // 计算当前高度对应的层级
      let newZoomLevel = 0
      for (let i = 0; i < this.GridHeightRule.length; i++) {
        if (height > this.GridHeightRule[i]!) {
          newZoomLevel = this.zoomLevelRule[i] ?? newZoomLevel
        }
      }
      // 倾斜视角或跨日期变更线时，近地高度可能对应极大可见范围，限制单次网格规模。
      const span = claclonSpanBylat(this.center.latitude, this.sideLength)
      const extent = Math.max(range.east - range.west, range.north - range.south)
      while (span * 3 ** newZoomLevel < extent / 360) newZoomLevel++
      if (this.zoomLevel !== newZoomLevel) {
        this.zoomLevel = newZoomLevel
        this.zoomLonSpan =
          claclonSpanBylat(this.center.latitude, this.sideLength) * Math.pow(3, this.zoomLevel) // 度
        zoomChange = true
      }
    }

    let indexChange = false
    if (rangeChange || zoomChange) {
      this.sceneRange = Cesium.Rectangle.clone(range, this.sceneRange)
      indexChange = this.judgeGridIndexChange()
    }

    if (zoomChange || indexChange) {
      this.drawHexGrid()
      scene.requestRender()
    }
  }

  /** 判断当前显示网格索引是否变化 */
  judgeGridIndexChange() {
    const centerLon = this.center.longitude
    const lonNumber = Math.floor((centerLon - this.range.west) / (this.zoomLonSpan * 3)) // 经度上一半的数量
    this.zoomLeft = centerLon - lonNumber * this.zoomLonSpan * 3
    const zoomRight = centerLon + lonNumber * this.zoomLonSpan * 3
    const centerLat = this.center.latitude
    const latNumber = Math.floor((centerLat - this.range.south) / (this.zoomLonSpan * Math.sqrt(3))) // 维度上一半的数量
    this.zoomBottom = centerLat - latNumber * this.zoomLonSpan * Math.sqrt(3)
    const zoomTop = centerLat + latNumber * this.zoomLonSpan * Math.sqrt(3)
    // 最小经度
    const minLon = Math.max(this.zoomLeft, this.sceneRange.west)
    const maxLon = Math.min(zoomRight, this.sceneRange.east)
    const minLat = Math.max(this.zoomBottom, this.sceneRange.south)
    const maxLat = Math.min(zoomTop, this.sceneRange.north)
    if (minLon >= maxLon || minLat >= maxLat) {
      return false
    }
    const lonStartIndex = Math.floor((minLon - this.zoomLeft) / (this.zoomLonSpan * 3)) // lon 起始索引
    const latStartIndex = Math.floor((minLat - this.zoomBottom) / (this.zoomLonSpan * Math.sqrt(3))) // lat 起始索引
    const lonEndIndex =
      lonStartIndex +
      Math.ceil(
        (maxLon - (this.zoomLeft + lonStartIndex * this.zoomLonSpan * 3)) / (this.zoomLonSpan * 3),
      ) // lon 结束索引
    const latEndIndex =
      latStartIndex +
      Math.ceil(
        (maxLat - (this.zoomBottom + latStartIndex * this.zoomLonSpan * Math.sqrt(3))) /
          (this.zoomLonSpan * Math.sqrt(3)),
      ) // lat 结束索引
    if (
      this.lonStartIndex !== lonStartIndex ||
      this.lonEndIndex !== lonEndIndex ||
      this.latStartIndex !== latStartIndex ||
      this.latEndIndex !== latEndIndex
    ) {
      this.lonStartIndex = lonStartIndex
      this.lonEndIndex = lonEndIndex
      this.latStartIndex = latStartIndex
      this.latEndIndex = latEndIndex
      return true
    }
    return false
  }

  // 重绘六边形网格
  drawHexGrid() {
    this.gridCollection.removeAll()
    // TODO 绘制六边形网格

    // console.log('重新绘制六边形网格', this.zoomLevel)
    // // 根据当前层级，算一遍中心点
    const firstTemp = [3, 2, 1, 6]
    const secondTemp = [3, 4, 5, 6]
    for (let j = this.latStartIndex; j <= this.latEndIndex; j++) {
      const line: Cesium.Cartesian3[] = []
      const secondLine: Cesium.Cartesian3[] = []
      for (let i = this.lonStartIndex; i <= this.lonEndIndex + 1; i++) {
        const centerX = this.zoomLeft + i * this.zoomLonSpan * 3
        const centerY = this.zoomBottom + j * this.zoomLonSpan * Math.sqrt(3)
        if (centerX < this.range.west || centerX > this.range.east) {
          continue
        }
        if (centerY < this.range.south || centerY > this.range.north) {
          continue
        }
        // 绘制六边形
        const tempLine: Cesium.Cartesian3[] = []
        let show = true
        firstTemp.forEach((e) => {
          const x = centerX + Math.cos((e * Math.PI) / 3) * this.zoomLonSpan
          const y = centerY + Math.sin((e * Math.PI) / 3) * this.zoomLonSpan
          if (
            x < this.range.west ||
            x > this.range.east ||
            y < this.range.south ||
            y > this.range.north
          ) {
            show = false
          }
          tempLine.push(Cesium.Cartesian3.fromDegrees(x, y))
        })
        const tempSecondLine: Cesium.Cartesian3[] = []
        let showSecond = true
        secondTemp.forEach((e) => {
          const x = centerX + Math.cos((e * Math.PI) / 3) * this.zoomLonSpan
          const y = centerY + Math.sin((e * Math.PI) / 3) * this.zoomLonSpan
          if (
            x < this.range.west ||
            x > this.range.east ||
            y < this.range.south ||
            y > this.range.north
          ) {
            showSecond = false
          }
          tempSecondLine.unshift(Cesium.Cartesian3.fromDegrees(x, y))
        })
        if (show && showSecond) {
          line.push(...tempLine)
          secondLine.unshift(...tempSecondLine)
          // 原调试分支：否则 console.log('跳过六边形: ', centerX, centerY)
        }
      }
      if (!line.length) continue
      this.gridCollection.add({
        positions: [...line, ...secondLine],
        width: 2, // 线宽
        material: Cesium.Material.fromType('Color', {
          color: Cesium.Color.fromCssColorString('#aaa').withAlpha(0.3),
        }),
        // 原配置 clampToGround: true，PolylineCollection 不支持该属性。
      })
    }
  }

  // 原绘制结束调试输出：console.log('2')
  // 生成六边形网格顶点数据
  calculateHexVertexGrid() {
    // TODO 计算六边形网格数据
    this.lonList = []
    this.latList = []
    if (!this.viewer) return
    if (this.calculateMode === BQHexGridCalculateMode.RANGE) {
      const result = calculateHexVertexByRange(this.range, this.sideLength, this.viewer)
      this.lonList = result.lonList
      this.latList = result.latList
    } else if (this.calculateMode === BQHexGridCalculateMode.CENTER) {
      calculateHexVertexByCenter()
    }
  }

  /** 销毁 */
  destroyed() {
    if (!this.viewer || this.viewer.isDestroyed()) return
    const scene = this.viewer.scene
    scene.preRender.removeEventListener(this.onScenePreRender)
    scene.primitives.remove(this.gridCollection)
    scene.requestRender()
    this.viewer = undefined
  }
}
const calculateHexVertexByCenter = () => {
  // TODO 根据中心点计算六边形顶点
}
const calculateHexVertexByRange = (
  range: Cesium.Rectangle,
  sideLength: number,
  viewer: Cesium.Viewer,
) => {
  const lonList: number[] = []
  const latList: number[] = []
  // TODO 根据范围计算六边形顶点
  // 计算中心点
  const centerLon = (range.west + range.east) / 2
  const centerLat = (range.south + range.north) / 2
  const rangeWidth = get2DDistance(range.west, centerLat, range.east, centerLat, viewer)
  const rangeHeight = get2DDistance(centerLon, centerLat, centerLon, range.north, viewer) * 2

  const longitudeSpan = claclonSpanBylat(centerLat, sideLength) // 边长度数
  const widthLength = rangeWidth / (2 * sideLength * 3) // 宽度方向六边形个数
  // 经度计算
  lonList.push(centerLon)
  for (let i = 1; i < widthLength; i++) {
    lonList.push(centerLon + longitudeSpan * 3 * i)
    lonList.unshift(centerLon - longitudeSpan * 3 * i)
  }
  // 维度计算
  latList.push(centerLat)
  const latLength = rangeHeight / 2 / (sideLength * Math.sqrt(3))
  for (let j = 1; j < latLength; j++) {
    latList.push(centerLat + j * (longitudeSpan * Math.sqrt(3)))
    latList.unshift(centerLat - j * (longitudeSpan * Math.sqrt(3)))
  }
  return { lonList, latList }
}

/**
 * 计算当前纬度下,指定距离对应的经度跨度,返回一个度数
 */
const claclonSpanBylat = (lat: number, dis: number): number => {
  const latRad = Cesium.Math.toRadians(lat)
  const metersPerDegreeLon = (2 * Math.PI * 6378137 * Math.cos(latRad)) / 360
  const longitudeSpan = dis / metersPerDegreeLon
  return longitudeSpan
}

/** 判断两个范围是否需要重新绘制 */
const needRedrawByRange = (newRange: Cesium.Rectangle, oldRange: Cesium.Rectangle): boolean => {
  if (
    newRange.west >= oldRange.west &&
    newRange.east <= oldRange.east &&
    newRange.south >= oldRange.south &&
    newRange.north <= oldRange.north
  ) {
    return false // 完全在上一个范围内, 不需要重新绘制
  }
  return true // 需要重新绘制
}

// 原 utils/math.ts
/** 获取两个点之间的距离 */
const get2DDistance = (
  lon1: number,
  lat1: number,
  lon2: number,
  lat2: number,
  viewer: Cesium.Viewer,
): number => {
  const scene = viewer.scene
  // 获取当前投影（2D模式下通常是Web墨卡托）
  const projection = scene.mapProjection
  const proj1 = projection.project(Cesium.Cartographic.fromDegrees(lon1, lat1))
  const proj2 = projection.project(Cesium.Cartographic.fromDegrees(lon2, lat2))

  // 使用Cesium的二维距离函数
  return Cesium.Cartesian2.distance(proj1, proj2)
}
// 原 utils/scene-cartesian.ts
/** 获取视口内点击位置的经纬度 */
const getCartesian = (position: Cesium.Cartesian2, scene: Cesium.Scene | undefined) => {
  if (!scene) return

  // 获取点击位置的屏幕坐标
  const windowPosition = position
  // 将屏幕坐标转换为笛卡尔坐标（世界坐标）
  const ray = scene.camera.getPickRay(windowPosition)
  let cartesian
  if (ray) {
    cartesian = scene.globe.pick(ray, scene)
  } // 未获取射线时，原示例输出“缺少 ray”。
  if (!cartesian) {
    const canvasPosition = position
    const windowPosition = new Cesium.Cartesian2(canvasPosition.x, canvasPosition.y)
    cartesian = scene.camera.pickEllipsoid(windowPosition, scene.globe.ellipsoid)
  }
  // 最后一步
  if (!cartesian) {
    // 需要深度纹理，开启 深度纹理，webgl2
    // scene.globe.depthTestAgainstTerrain = true;
    if (scene.pickPositionSupported) cartesian = scene.pickPosition(position)
  }
  if (cartesian) {
    const cartographic = Cesium.Cartographic.fromCartesian(cartesian)
    const longitude = Cesium.Math.toDegrees(cartographic.longitude) // 经度
    const latitude = Cesium.Math.toDegrees(cartographic.latitude) // 纬度
    return { longitude, latitude }
  } else {
    return undefined
  }
}

/** 获取2D视口内经纬度范围 */
const get2DViewRectangle = (scene: Cesium.Scene): Cesium.Rectangle => {
  // 获取画布尺寸
  const canvas = scene.canvas
  const width = canvas.clientWidth
  const height = canvas.clientHeight

  // 左下角
  const leftBottom = getCartesian(new Cesium.Cartesian2(0, height), scene)
  const leftLon = leftBottom?.longitude
  const leftLat = leftBottom?.latitude
  // 右上角
  const rightTop = getCartesian(new Cesium.Cartesian2(width, 0), scene)
  const rightLon = rightTop?.longitude
  const rightLat = rightTop?.latitude
  // 左上角
  const leftTop = getCartesian(new Cesium.Cartesian2(0, 0), scene)
  const leftTopLon = leftTop?.longitude
  const leftTopLat = leftTop?.latitude
  // 右下角
  const rightBottom = getCartesian(new Cesium.Cartesian2(width, height), scene)
  const rightBottomLon = rightBottom?.longitude
  const rightBottomLat = rightBottom?.latitude

  const minL = Math.min(
    180,
    leftLon === undefined ? 180 : leftLon,
    rightLon === undefined ? 180 : rightLon,
    leftTopLon === undefined ? 180 : leftTopLon,
    rightBottomLon === undefined ? 180 : rightBottomLon,
  )
  const maxL = Math.max(
    -180,
    leftLon === undefined ? -180 : leftLon,
    rightLon === undefined ? -180 : rightLon,
    leftTopLon === undefined ? -180 : leftTopLon,
    rightBottomLon === undefined ? -180 : rightBottomLon,
  )
  const minLa = Math.min(
    90,
    leftLat === undefined ? 90 : leftLat,
    rightLat === undefined ? 90 : rightLat,
    leftTopLat === undefined ? 90 : leftTopLat,
    rightBottomLat === undefined ? 90 : rightBottomLat,
  )
  const maxLa = Math.max(
    -90,
    leftLat === undefined ? -90 : leftLat,
    rightLat === undefined ? -90 : rightLat,
    leftTopLat === undefined ? -90 : leftTopLat,
    rightBottomLat === undefined ? -90 : rightBottomLat,
  )
  const minLon = Math.min(minL, maxL)
  const minLat = Math.min(minLa, maxLa)
  const maxLon = Math.max(minL, maxL)
  const maxLat = Math.max(minLa, maxLa)
  return new Cesium.Rectangle(minLon, minLat, maxLon, maxLat)
}

function visibleRange(scene: Cesium.Scene) {
  if (scene.mode === Cesium.SceneMode.SCENE2D) return get2DViewRectangle(scene)
  // 三维远景的四个角可能全部落在天空，改用相机可见范围。
  const rect = scene.camera.computeViewRectangle(scene.globe.ellipsoid)
  if (!rect) return
  const degrees = Cesium.Math.toDegrees
  const wraps = rect.east < rect.west
  return new Cesium.Rectangle(
    wraps ? -180 : degrees(rect.west),
    degrees(rect.south),
    wraps ? 180 : degrees(rect.east),
    degrees(rect.north),
  )
}

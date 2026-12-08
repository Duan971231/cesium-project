import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

export class RadarMark {
  viewer: Cesium.Viewer
  id: string
  shortwaveRange: number
  longitude: number
  latitude: number
  position: Cesium.Cartesian3
  heading: number = 0
  off?: () => void
  positionArr: number[]
  constructor(viewer: Cesium.Viewer, shortwaveRange: number, position: Cesium.Cartographic) {
    this.viewer = viewer
    this.id = Cesium.createGuid()
    this.shortwaveRange = shortwaveRange
    this.longitude = position.longitude
    this.latitude = position.latitude
    this.position = Cesium.Cartesian3.fromDegrees(position.longitude, position.latitude)
    this.positionArr = this.calcPoints(this.longitude, this.latitude, this.shortwaveRange, 0) //储存脏数据
    this.addEntities()
  }
  addEntities() {
    this.viewer.entities.add({
      id: this.id,
      position: this.position,
      wall: {
        positions: new Cesium.CallbackProperty(() => {
          return Cesium.Cartesian3.fromDegreesArrayHeights(this.positionArr)
        }, false),
        material: Cesium.Color.fromCssColorString('#00dcff82'),
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0.0, 10.5e6),
      },
      ellipsoid: {
        radii: new Cesium.Cartesian3(this.shortwaveRange, this.shortwaveRange, this.shortwaveRange),
        maximumCone: Cesium.Math.toRadians(90),
        material: Cesium.Color.fromCssColorString('#00dcff82'),
        outline: true,
        outlineColor: Cesium.Color.fromCssColorString('#00dcff82'),
        outlineWidth: 1,
        distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0.0, 10.5e6),
      },
    })
    this.addPostRender()
  }
  addPostRender() {
    this.off = this.viewer.clock.onTick.addEventListener(() => {
      this.heading += 10.0 //可调节转动速度
      this.positionArr = this.calcPoints(
        this.longitude,
        this.latitude,
        this.shortwaveRange,
        this.heading,
      )
    })
  }
  calcPoints(x1: number, y1: number, radius: number, heading: number) {
    const m = Cesium.Transforms.eastNorthUpToFixedFrame(Cesium.Cartesian3.fromDegrees(x1, y1))
    const rx = radius * Math.cos((heading * Math.PI) / 180.0)
    const ry = radius * Math.sin((heading * Math.PI) / 180.0)
    const translation = Cesium.Cartesian3.fromElements(rx, ry, 0)
    const d = Cesium.Matrix4.multiplyByPoint(m, translation, new Cesium.Cartesian3())
    const c = Cesium.Cartographic.fromCartesian(d)
    const x2 = Cesium.Math.toDegrees(c.longitude)
    const y2 = Cesium.Math.toDegrees(c.latitude)
    return this.computeCirclularFlight(x1, y1, x2, y2, 0, 90)
  }
  computeCirclularFlight(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    fx: number,
    angle: number,
  ) {
    const positionArr = []
    positionArr.push(x1)
    positionArr.push(y1)
    positionArr.push(0)
    const radius = Cesium.Cartesian3.distance(
      Cesium.Cartesian3.fromDegrees(x1, y1),
      Cesium.Cartesian3.fromDegrees(x2, y2),
    )
    for (let i = fx; i <= fx + angle; i++) {
      const h = radius * Math.sin((i * Math.PI) / 180.0)
      const r = Math.cos((i * Math.PI) / 180.0)
      const x = (x2 - x1) * r + x1
      const y = (y2 - y1) * r + y1
      positionArr.push(x)
      positionArr.push(y)
      positionArr.push(h)
    }
    return positionArr
  }
}

/** 5-2-9 雷达遮罩 · component/Five/Cesium5_2_9RadarMark.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    const effect = new RadarMark(viewer, 100000.0, new Cesium.Cartographic(-75, 39))
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(-75, 39, 700000.0),
    })
    scope.own(() => {
      effect.off?.()
      viewer.entities.removeById(effect.id)
    })
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

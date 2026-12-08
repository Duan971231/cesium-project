import * as Cesium from 'cesium'

import { demoScope, preserveClock } from '../common/demoScope'

/** 2-5-4 模型插值运动 · 原文件 component/Two/Model/Cesium2_5_4ModelRoaming.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    scope.own(preserveClock(viewer))
    // 原 Vue 内嵌的 LineString 坐标按原顺序保存在 2_5_4Route.json。
    // 原 Roaming(viewer, { time: 30 }) 的采样、插值、路径和时钟直接在此展开。
    const response = await fetch(import.meta.env.BASE_URL + 'demos/data/2_5_4Route.json', {
      signal: signal ?? null,
    })
    if (!response.ok) throw new Error('轨迹加载失败 ' + response.status)
    const coordinates: unknown = await response.json()
    scope.check()
    if (!Array.isArray(coordinates) || coordinates.length < 2) throw new Error('轨迹至少需要两个点')
    const lines = coordinates.map((point) => {
      if (!Array.isArray(point) || !Number.isFinite(point[0]) || !Number.isFinite(point[1]))
        throw new Error('轨迹坐标无效')
      return Cesium.Cartesian3.fromDegrees(point[0], point[1], 1000)
    })
    const start = Cesium.JulianDate.now()
    const stop = Cesium.JulianDate.addSeconds(start, 30, new Cesium.JulianDate())
    const position = new Cesium.SampledPositionProperty()
    lines.forEach((point, index) =>
      position.addSample(
        Cesium.JulianDate.addSeconds(
          start,
          (30 * index) / (lines.length - 1),
          new Cesium.JulianDate(),
        ),
        point,
      ),
    )
    position.setInterpolationOptions({
      interpolationDegree: 1,
      interpolationAlgorithm: Cesium.LinearApproximation,
    })
    const entity = scope.addEntity({
      position,
      orientation: new Cesium.VelocityOrientationProperty(position),
      availability: new Cesium.TimeIntervalCollection([new Cesium.TimeInterval({ start, stop })]),
      model: {
        uri: import.meta.env.BASE_URL + 'demos/images/glb/F15.glb',
        scale: 30,
        minimumPixelSize: 48,
      },
      path: { show: true, width: 2, resolution: 0.1 },
      polyline: { positions: lines, show: true, material: Cesium.Color.RED },
    })
    Object.assign(viewer.clock, {
      startTime: start,
      stopTime: stop,
      currentTime: start.clone(),
      clockRange: Cesium.ClockRange.LOOP_STOP,
      multiplier: 1,
      shouldAnimate: true,
    })
    viewer.trackedEntity = entity
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

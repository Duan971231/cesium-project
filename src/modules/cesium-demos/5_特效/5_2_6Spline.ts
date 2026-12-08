import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 5-2-6 插值 · component/Five/Cesium5_2_6Spline.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()
    const entities: Cesium.Entity[] = []
    function add(options: Cesium.Entity.ConstructorOptions | Cesium.Entity) {
      const entity = scope.addEntity(options)
      entities.push(entity)
      return entity
    }

    const controls: Cesium.Cartesian3[] = [
      Cesium.Cartesian3.fromDegrees(110, 10),
      Cesium.Cartesian3.fromDegrees(111, 11),
      Cesium.Cartesian3.fromDegrees(112, 9),
      Cesium.Cartesian3.fromDegrees(114, 10),
      Cesium.Cartesian3.fromDegrees(113, 8),
    ]
    for (let i = 0; i < controls.length; i++) {
      add({
        position: controls[i]!,
        point: {
          color: Cesium.Color.RED,
          pixelSize: 10,
        },
      })
    }

    // -----------------------直线--------------------------
    const spline = new Cesium.LinearSpline({
      times: [0.0, 0.25, 0.5, 0.75, 1],
      points: controls,
    })

    const positions: Cesium.Cartesian3[] = []
    for (let i = 0; i <= 100; i++) {
      const cartesian3 = spline.evaluate(i / 100)
      if (typeof cartesian3 !== 'number') positions.push(cartesian3)
      add({
        position: cartesian3 as Cesium.Cartesian3,
        point: {
          color: Cesium.Color.YELLOW,
          pixelSize: 6,
        },
      })
    }

    add({
      name: 'LinearSpline',
      polyline: {
        positions: positions,
        width: 3,
        material: Cesium.Color.GREEN,
      },
    })
    // -----------------------直线--------------------------

    // -----------------------曲线--------------------------
    // 创建CatmullRomSpline对象
    const spline1 = new Cesium.CatmullRomSpline({
      points: controls,
      times: [0.0, 0.25, 0.5, 0.75, 1],
    })

    // 插值100个点
    const positions1: Cesium.Cartesian3[] = []
    for (let i = 0; i <= 100; i++) {
      const cartesian3 = spline1.evaluate(i / 100)
      positions1.push(cartesian3)
      add({
        position: cartesian3,
        point: {
          color: Cesium.Color.BLUE,
          pixelSize: 6,
        },
      })
    }

    // 将插值所有的点绘制成线
    add({
      name: 'CatmullRomSpline',
      polyline: {
        positions: positions1,
        width: 3,
        material: Cesium.Color.WHITE,
      },
    })
    // -----------------------曲线--------------------------

    viewer.zoomTo(entities)

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

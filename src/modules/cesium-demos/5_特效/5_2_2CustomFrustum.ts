import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 5-2-2 手动视锥体 · component/Five/Cesium5_2_2CustomFrustum.vue */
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

    viewer.scene.globe.depthTestAgainstTerrain = true

    const p1 = { x: -90, y: 40, z: 0 }
    const p2 = { x: -90, y: 30, z: 0 }
    const p3 = { x: -100, y: 30, z: 0 }
    const p4 = { x: -100, y: 40, z: 0 }
    const p5 = { x: -95, y: 35, z: 2000000 }

    let c1 = new Cesium.PolygonHierarchy(
      Cesium.Cartesian3.fromDegreesArrayHeights([
        p1.x,
        p1.y,
        p1.z,
        p2.x,
        p2.y,
        p2.z,
        p5.x,
        p5.y,
        p5.z,
      ]),
    )
    let c2 = new Cesium.PolygonHierarchy(
      Cesium.Cartesian3.fromDegreesArrayHeights([
        p3.x,
        p3.y,
        p3.z,
        p2.x,
        p2.y,
        p2.z,
        p5.x,
        p5.y,
        p5.z,
      ]),
    )
    let c3 = new Cesium.PolygonHierarchy(
      Cesium.Cartesian3.fromDegreesArrayHeights([
        p3.x,
        p3.y,
        p3.z,
        p4.x,
        p4.y,
        p4.z,
        p5.x,
        p5.y,
        p5.z,
      ]),
    )
    let c4 = new Cesium.PolygonHierarchy(
      Cesium.Cartesian3.fromDegreesArrayHeights([
        p1.x,
        p1.y,
        p1.z,
        p4.x,
        p4.y,
        p4.z,
        p5.x,
        p5.y,
        p5.z,
      ]),
    )

    add({
      polygon: {
        hierarchy: new Cesium.CallbackProperty(() => {
          return c1
        }, false),
        perPositionHeight: true,
        material: Cesium.Color.CYAN.withAlpha(0.5),
        outline: true,
        outlineColor: Cesium.Color.BLACK,
      },
    })

    let i = 0
    const animationInterval = window.setInterval(() => {
      i = i + 0.01
      c1 = new Cesium.PolygonHierarchy(
        Cesium.Cartesian3.fromDegreesArrayHeights([
          p1.x + i,
          p1.y + i,
          p1.z,
          p2.x + i,
          p2.y + i,
          p2.z,
          p5.x + i,
          p5.y + i,
          p5.z,
        ]),
      )
      c2 = new Cesium.PolygonHierarchy(
        Cesium.Cartesian3.fromDegreesArrayHeights([
          p3.x + i,
          p3.y + i,
          p3.z,
          p2.x + i,
          p2.y + i,
          p2.z,
          p5.x + i,
          p5.y + i,
          p5.z,
        ]),
      )
      c3 = new Cesium.PolygonHierarchy(
        Cesium.Cartesian3.fromDegreesArrayHeights([
          p3.x + i,
          p3.y + i,
          p3.z,
          p4.x + i,
          p4.y + i,
          p4.z,
          p5.x + i,
          p5.y + i,
          p5.z,
        ]),
      )
      c4 = new Cesium.PolygonHierarchy(
        Cesium.Cartesian3.fromDegreesArrayHeights([
          p1.x + i,
          p1.y + i,
          p1.z,
          p4.x + i,
          p4.y + i,
          p4.z,
          p5.x + i,
          p5.y + i,
          p5.z,
        ]),
      )
    }, 20)

    add({
      polygon: {
        hierarchy: new Cesium.CallbackProperty(() => {
          return c2
        }, false),
        perPositionHeight: true,
        material: Cesium.Color.CYAN.withAlpha(0.5),
        outline: true,
        outlineColor: Cesium.Color.BLACK,
      },
    })

    add({
      polygon: {
        hierarchy: new Cesium.CallbackProperty(() => {
          return c3
        }, false),
        perPositionHeight: true,
        material: Cesium.Color.CYAN.withAlpha(0.5),
        outline: true,
        outlineColor: Cesium.Color.BLACK,
      },
    })
    add({
      polygon: {
        hierarchy: new Cesium.CallbackProperty(() => {
          return c4
        }, false),
        perPositionHeight: true,
        material: Cesium.Color.CYAN.withAlpha(0.5),
        outline: true,
        outlineColor: Cesium.Color.BLACK,
      },
    })

    viewer.zoomTo(entities)
    scope.own(() => window.clearInterval(animationInterval))
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

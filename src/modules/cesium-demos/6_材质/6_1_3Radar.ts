import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 6-1-3 雷达 · component/Six/Cesium6_1_3Radar.vue */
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

    let rotation = Cesium.Math.toRadians(30)

    function getRotationValue() {
      rotation -= 0.02
      return rotation
    }

    function drawCanvas() {
      const canvas = document.createElement('canvas')
      canvas.id = 'canvas-a'
      canvas.width = 300
      canvas.height = 300

      const context = canvas.getContext('2d')
      if (!context) return canvas
      const grd = context.createLinearGradient(175, 100, canvas.width, 150)
      grd.addColorStop(0, 'rgba(0,255,0,0)')
      grd.addColorStop(1, 'rgba(0,255,0,1)')
      context.fillStyle = grd
      context.beginPath()
      context.moveTo(150, 150)
      context.arc(150, 150, 140, (-90 / 180) * Math.PI, 0)
      context.fill()
      return canvas
    }

    add({
      name: 'Rotating rectangle with rotating texture coordinate',
      rectangle: {
        coordinates: new Cesium.CallbackProperty(function () {
          return Cesium.Rectangle.fromDegrees(-75.0, 30.0, -70.0, 35.0)
        }, false),
        material: new Cesium.ImageMaterialProperty({
          image: new Cesium.CallbackProperty(drawCanvas, false),
          transparent: true,
        }),
        rotation: new Cesium.CallbackProperty(getRotationValue, false),
        stRotation: new Cesium.CallbackProperty(getRotationValue, false),
      },
    })

    viewer.zoomTo(entities)

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

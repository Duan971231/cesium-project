import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'
import { registerDemoMaterial } from '../common/registerDemoMaterial'

export class RadarPrimitiveMaterialProperty {
  color: Cesium.Color
  time: number
  duration: number
  repeat: number
  offset: number
  thickness: number
  definitionChanged: Cesium.Event
  isConstant = false
  constructor(options: Partial<RadarPrimitiveMaterialProperty>) {
    this.color = options.color || Cesium.Color.RED
    this.definitionChanged = new Cesium.Event()
    this.time = options.time || Date.now()
    this.duration = options.duration || 2000
    this.repeat = options.repeat || 30
    this.offset = options.offset || 0
    this.thickness = options.thickness || 0.3
  }

  getType() {
    return 'radarPrimitive'
  }

  getValue(time: Cesium.JulianDate, result: Record<string, unknown> = {}) {
    if (!Cesium.defined(result)) {
      result = {}
    }
    result['color'] = this.color

    result['time'] = ((new Date().getTime() - this.time) % this.duration) / this.duration / 10
    result['repeat'] = this.repeat
    result['offset'] = this.offset
    result['thickness'] = this.thickness
    return result
  }

  equals(other: unknown) {
    return (
      this === other ||
      (other instanceof RadarPrimitiveMaterialProperty && equals(this.color, other.color))
    )
  }
}

const equals = function (left: Cesium.Color, right: Cesium.Color) {
  return left === right || (Cesium.defined(left) && left.equals(right))
}

/** 5-2-4 自定义圆锥体 · component/Five/Cesium5_2_4CustromCylinder.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    const glsl =
      'uniform vec4 color;\n\
                          uniform float repeat;\n\
                          uniform float offset;\n\
                          uniform float thickness;\n\
                          czm_material czm_getMaterial(czm_materialInput materialInput){\n\
                              czm_material material = czm_getDefaultMaterial(materialInput);\n\
                              float sp = 1.0/repeat;\n\
                              vec2 st = materialInput.st;\n\
                              float dis = distance(st, vec2(0.5));\n\
                              float m = mod(dis + offset-time, sp);\n\
                              float a = step(sp*(1.0-thickness), m); \n\
                              material.diffuse = color.rgb;\n\
                              material.alpha = a * color.a;\n\
                              return material;\n\
                          }'
    registerDemoMaterial('radarPrimitive', {
      fabric: {
        type: 'radarPrimitive',
        uniforms: {
          color: new Cesium.Color(1.0, 0.0, 0.0, 0.5),
          //   image: Cesium.Material.radarPrimitiveImage,
          time: 0,
          repeat: 30,
          offset: 0,
          thickness: 0.3,
        },
        source: glsl,
      },
      translucent: true,
    })

    const position = Cesium.Cartesian3.fromDegrees(114, 35, 750000.0)
    const heading = Cesium.Math.toRadians(135)
    const pitch = Cesium.Math.toRadians(0)
    const roll = Cesium.Math.toRadians(0)
    const hpr = new Cesium.HeadingPitchRoll(heading, pitch, roll)
    const orientation = Cesium.Transforms.headingPitchRollQuaternion(position, hpr)
    const cylinder = scope.addEntity({
      name: 'Red cone',
      position: Cesium.Cartesian3.fromDegrees(114, 35, 500000.0),
      orientation: orientation,
      cylinder: {
        length: 500000,
        topRadius: 0,
        bottomRadius: 50000,
        material: new RadarPrimitiveMaterialProperty({
          color: Cesium.Color.CORAL,
          thickness: 0.1,
        }),
      },
    })
    viewer.zoomTo(cylinder)

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

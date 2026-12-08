import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'
import { registerDemoMaterial } from '../common/registerDemoMaterial'

export class EllipsoidFadeMaterialProperty {
  definitionChanged: Cesium.Event
  color: Cesium.Color
  duration: number
  time: number
  isConstant = false
  constructor(color: Cesium.Color, duration: number) {
    this.definitionChanged = new Cesium.Event()
    this.color = color || Cesium.Color.BLUE
    this.duration = duration || 1000
    this.time = new Date().getTime()
  }

  getType() {
    return 'EllipsoidFade'
  }

  getValue(time: Cesium.JulianDate, result: Record<string, unknown> = {}) {
    if (!Cesium.defined(result)) {
      result = {}
    }
    result['color'] = this.color
    if (this.duration) {
      result['time'] = ((new Date().getTime() - this.time) % this.duration) / this.duration
    }
    return result
  }

  equals(other: unknown) {
    return (
      this === other ||
      (other instanceof EllipsoidFadeMaterialProperty && equals(this.color, other.color))
    )
  }
}
const equals = function (left: Cesium.Color, right: Cesium.Color) {
  return left === right || (Cesium.defined(left) && left.equals(right))
}

/** 6-1-4 动态扩散点 · component/Six/Cesium6_1_4EllipsoidFade.vue */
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

    const glsl =
      'czm_material czm_getMaterial(czm_materialInput materialInput)\n' +
      '{\n' +
      'czm_material material = czm_getDefaultMaterial(materialInput);\n' +
      'material.diffuse = 1.5 * color.rgb;\n' +
      'vec2 st = materialInput.st;\n' +
      'float dis = distance(st, vec2(0.5, 0.5));\n' +
      'float per = fract(time);\n' +
      'if(dis > per * 0.5){\n' +
      'material.alpha = 0.0;\n' +
      'discard;\n' +
      '}else {\n' +
      'material.alpha = color.a  * dis / per / 1.0;\n' +
      '}\n' +
      'return material;\n' +
      '}'
    registerDemoMaterial('EllipsoidFade', {
      fabric: {
        type: 'EllipsoidFade',
        uniforms: {
          color: new Cesium.Color(1.0, 0.0, 0.0, 1),
          time: 1,
        },
        source: glsl,
      },
      translucent: true,
    })

    const entity = new Cesium.Entity({
      ellipse: {
        height: 100,
        semiMinorAxis: 3000.0,
        semiMajorAxis: 3000.0,
        material: new EllipsoidFadeMaterialProperty(Cesium.Color.RED, 3000),
      },
      id: 'temporary',
      position: Cesium.Cartesian3.fromDegrees(121.466139, 31.257341, 0),
    })
    add(entity)
    viewer.zoomTo(entities)

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

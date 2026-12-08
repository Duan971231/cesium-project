import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'
import { registerDemoMaterial } from '../common/registerDemoMaterial'

export class CircleWaveMaterialProperty {
  definitionChanged: Cesium.Event
  color: Cesium.Color
  duration: number
  time: number
  gradient: number = 0.1
  count: number = 2
  isConstant = false
  constructor(color: Cesium.Color, duration: number, gradiend: number, count: number) {
    this.definitionChanged = new Cesium.Event()
    this.gradient = gradiend
    this.count = count
    this.color = color || Cesium.Color.BLUE
    this.duration = duration || 1000
    this.time = new Date().getTime()
  }

  getType() {
    return 'CircleWave'
  }

  getValue(time: Cesium.JulianDate, result: Record<string, unknown> = {}) {
    if (!Cesium.defined(result)) {
      result = {}
    }
    result['color'] = this.color
    if (this.duration) {
      result['time'] = ((new Date().getTime() - this.time) % this.duration) / this.duration
    }
    result['count'] = this.count
    result['gradient'] = 1 + 10 * (1 - this.gradient)
    return result
  }

  equals(other: unknown) {
    return (
      this === other ||
      (other instanceof CircleWaveMaterialProperty &&
        equals(this.color, other.color) &&
        this.duration === other.duration &&
        this.count === other.count &&
        this.gradient === other.gradient)
    )
  }
}
const equals = function (left: Cesium.Color, right: Cesium.Color) {
  return left === right || (Cesium.defined(left) && left.equals(right))
}

/** 6-1-5 水波纹 · component/Six/Cesium6_1_5CircleWove.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    const glsl = `
  czm_material czm_getMaterial(czm_materialInput materialInput) {
    czm_material material = czm_getDefaultMaterial(materialInput);
    material.diffuse = 1.5 * color.rgb;
    vec2 st = materialInput.st;
    vec3 str = materialInput.str;
    float dis = distance(st, vec2(0.5, 0.5));
    float per = fract(time);
    if (abs(str.z) > 0.001) {
      discard;
    }
    if (dis > 0.5) {
      discard;
    } else {
      float perDis = 0.5 / count;
      float disNum;
      float bl = .0;
      for (int i = 0; i <= 9; i++) {
        if (float(i) <= count) {
          disNum = perDis *float(i) - dis + per / count;
          if (disNum > 0.0) {
            if (disNum < perDis) {
              bl = 1.0 - disNum / perDis;
            } else if(disNum - perDis < perDis) {
              bl = 1.0 - abs(1.0 - disNum / perDis);
            }
            material.alpha = pow(bl, gradient);
          }
        }
      }
    }
    return material;
  }`
    registerDemoMaterial('CircleWave', {
      fabric: {
        type: 'CircleWave',
        uniforms: {
          color: new Cesium.Color(181, 241, 254, 1),
          time: 1,
          count: 1,
          gradient: 0.1,
        },
        source: glsl,
      },
      translucent: true,
    })
    const entity = scope.addEntity({
      position: Cesium.Cartesian3.fromDegrees(116.36485552299206, 39.99754814959118, 100),
      ellipse: {
        semiMinorAxis: 1000,
        semiMajorAxis: 1000,
        height: 10,
        material: new CircleWaveMaterialProperty(
          Cesium.Color.fromCssColorString('#FFCB33'),
          3000,
          0,
          4,
        ),
      },
    })
    viewer.zoomTo(entity)

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

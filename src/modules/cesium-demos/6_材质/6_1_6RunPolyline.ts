import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'
import { registerDemoMaterial } from '../common/registerDemoMaterial'

export class RunPolylineMaterialProperty {
  definitionChanged: Cesium.Event
  color: Cesium.Color
  duration: number
  time: number
  isConstant = false
  imageUrl: string
  _d: number
  constructor(color: Cesium.Color, duration: number, d: number, imgUrl: string) {
    this.definitionChanged = new Cesium.Event()
    this.imageUrl = imgUrl
    this._d = d
    this.color = color || Cesium.Color.BLUE
    this.duration = duration || 1000
    this.time = new Date().getTime()
  }

  getType() {
    return 'RunPolyline'
  }

  getValue(time: Cesium.JulianDate, result: Record<string, unknown> = {}) {
    if (!Cesium.defined(result)) {
      result = {}
    }
    result['color'] = this.color
    result['image'] = this.imageUrl
    result['time'] =
      (((new Date().getTime() - this.time) % this.duration) / this.duration) * this._d
    return result
  }

  equals(other: unknown) {
    return (
      this === other ||
      (other instanceof RunPolylineMaterialProperty &&
        equals(this.color, other.color) &&
        this.duration === other.duration)
    )
  }
}
const equals = function (left: Cesium.Color, right: Cesium.Color) {
  return left === right || (Cesium.defined(left) && left.equals(right))
}

/** 6-1-6 流动线 · component/Six/Cesium6_1_6RunPolyline.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    const glsl = `
    czm_material czm_getMaterial(czm_materialInput materialInput)
    {
        czm_material material = czm_getDefaultMaterial(materialInput);
        vec2 st = materialInput.st;
        vec4 colorImage = texture(image, vec2(fract(st.s - time), st.t));
        material.alpha = colorImage.a * color.a;
        material.diffuse = (colorImage.rgb+color.rgb)/2.0;
        return material;
    }`
    registerDemoMaterial('RunPolyline', {
      fabric: {
        type: 'RunPolyline',
        uniforms: {
          color: new Cesium.Color(0.0, 0.0, 1.0, 0.5),
          image: '',
          time: -20,
        },
        source: glsl,
      },
      translucent: true,
    })

    scope.addEntity({
      name: 'PolylineTrail',
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArrayHeights([
          100, 30, 250000, 80, 30, 250000, 80, 31, 250000, 100, 31, 250000,
        ]),
        material: new RunPolylineMaterialProperty(
          Cesium.Color.WHITE,
          3000,
          1,
          import.meta.env.BASE_URL + 'demos/images/line.png',
        ),
      },
    })

    scope.addEntity({
      name: 'PolylineTrail',
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArrayHeights([
          100, 40, 250000, 80, 40, 250000, 80, 40.1, 250000, 100, 40.1, 250000,
        ]),
        material: new RunPolylineMaterialProperty(
          Cesium.Color.WHITE,
          1000,
          1,
          import.meta.env.BASE_URL + 'demos/images/line1.png',
        ),
      },
    })
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(90, 35, 3200000) })
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

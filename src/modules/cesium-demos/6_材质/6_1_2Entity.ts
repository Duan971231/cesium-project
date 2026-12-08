import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'
import { registerDemoMaterial } from '../common/registerDemoMaterial'

export class PolylineTrailLinkMaterialProperty {
  definitionChanged: Cesium.Event
  color: Cesium.Color
  duration: number
  time: number
  linkImage: string
  isConstant = false
  constructor(color: Cesium.Color, duration: number, img: string) {
    this.definitionChanged = new Cesium.Event()
    this.color = color
    this.duration = duration
    this.time = new Date().getTime()
    this.linkImage = img
  }
  getType = () => {
    return 'DemoEntityPolylineTrailLink'
  }

  getValue(time: Cesium.JulianDate, result: Record<string, unknown> = {}) {
    if (!Cesium.defined(result)) {
      result = {}
    }
    result['color'] = this.color
    result['image'] = this.linkImage
    result['time'] = ((new Date().getTime() - this.time) % this.duration) / this.duration / 10
    return result
  }
  equals(other: unknown) {
    return (
      this === other ||
      (other instanceof PolylineTrailLinkMaterialProperty && equals(this.color, other.color))
    )
  }
}
const equals = function (left: Cesium.Color, right: Cesium.Color) {
  return left === right || (Cesium.defined(left) && left.equals(right))
}

/** 6-1-2 Entity · component/Six/Cesium6_1_2Entity.vue */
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

    const glsl = `czm_material czm_getMaterial(czm_materialInput materialInput)
    {
         czm_material material = czm_getDefaultMaterial(materialInput);
         vec2 st = materialInput.st;
         //time = speed * czm_frameNumber * 0.001;
         vec4 colorImage = texture(image, vec2(fract(st.s - time), st.t));
         material.alpha = colorImage.a * color.a;
         material.diffuse = color.rgb;
         return material;
     }`

    registerDemoMaterial('DemoEntityPolylineTrailLink', {
      fabric: {
        type: 'DemoEntityPolylineTrailLink',
        uniforms: {
          color: new Cesium.Color(1.0, 0.0, 0.0, 0.5),
          image: import.meta.env.BASE_URL + 'demos/images/line1.png',
          time: 0,
        },
        source: glsl,
      },
      translucent: true,
    })
    add({
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray([-112, 36, -100, 38, -90, 42]),
        width: 3,
        material: new PolylineTrailLinkMaterialProperty(
          Cesium.Color.fromCssColorString('#7ffeff'),
          3000,
          // 原示例的 arrow.png 缺失，改用同库的箭头纹理。
          import.meta.env.BASE_URL + 'demos/images/jt.png',
        ),
      },
    })
    viewer.zoomTo(entities)

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

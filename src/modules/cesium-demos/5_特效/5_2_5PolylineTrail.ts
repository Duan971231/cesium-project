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
    return 'PolylineTrailLink'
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

/** 5-2-5 立体墙 · component/Five/Cesium5_2_5PolylineTrailvue.vue */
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
    
    // GLSL 3.0: 使用 texture() 函数
   vec4 colorImage = texture(image, vec2(fract(st.s - time), st.t));
    
    material.alpha = colorImage.a * color.a;
    material.diffuse = (colorImage.rgb + color.rgb) * 0.5;
    
    return material;
}`
    registerDemoMaterial('PolylineTrailLink', {
      fabric: {
        type: 'PolylineTrailLink',
        uniforms: {
          color: new Cesium.Color(1.0, 0.0, 0.0, 0.5),
          image: '',
          time: 4,
        },
        source: glsl,
      },
      translucent: true,
    })

    add({
      name: '动态立体墙',
      wall: {
        positions: Cesium.Cartesian3.fromDegreesArray([
          117.154815, 31.853495, 117.151215, 31.844734, 117.154457, 31.848152, 117.154815,
          31.853495,
        ]),
        maximumHeights: [60, 60, 60, 60],
        minimumHeights: [10, 10, 10, 10],
        material: new PolylineTrailLinkMaterialProperty(
          Cesium.Color.ORANGE.withAlpha(0.5),
          3000,
          import.meta.env.BASE_URL + 'demos/images/buildings-colors.png',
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

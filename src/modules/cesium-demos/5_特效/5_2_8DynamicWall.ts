import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'
import { registerDemoMaterial } from '../common/registerDemoMaterial'

export class DynamicWallMaterialProperty {
  definitionChanged: Cesium.Event
  color: Cesium.Color
  duration: number
  time: number
  image: string
  isConstant = false
  constructor(color: Cesium.Color, duration: number, image: string) {
    this.definitionChanged = new Cesium.Event()
    this.color = color || Cesium.Color.BLUE
    this.duration = duration || 1000
    this.image = image
    this.time = new Date().getTime()
  }

  getType() {
    return 'DynamicWall'
  }

  getValue(time: Cesium.JulianDate, result: Record<string, unknown> = {}) {
    if (!Cesium.defined(result)) {
      result = {}
    }
    result['color'] = this.color
    result['image'] = this.image
    if (this.duration) {
      result['time'] = ((new Date().getTime() - this.time) % this.duration) / this.duration
    }
    // viewer.scene.requestRender();
    return result
  }

  equals(other: unknown) {
    return (
      this === other ||
      (other instanceof DynamicWallMaterialProperty && equals(this.color, other.color))
    )
  }
}
const equals = function (left: Cesium.Color, right: Cesium.Color) {
  return left === right || (Cesium.defined(left) && left.equals(right))
}

/** 5-2-8 电子栏杆 · component/Five/Cesium5_2_8DynamicWall.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    const glsl = `czm_material czm_getMaterial(czm_materialInput materialInput)
{
    czm_material material = czm_getDefaultMaterial(materialInput);
    vec2 st = materialInput.st;
    
    // GLSL 3.0: 使用 texture() 替代 texture2D()
    vec4 colorImage = texture(image, vec2(fract(23.0 * st.s + time), fract(st.t)));
    
    // GLSL 3.0: 不需要单独声明 fragColor 作为输出
    vec4 fragColor;
    fragColor.rgb = (colorImage.rgb + color.rgb) / 1.0;
    fragColor = czm_gammaCorrect(fragColor);
    
    material.diffuse = colorImage.rgb;
    material.alpha = colorImage.a;
    material.emission = fragColor.rgb;
    
    return material;
}`
    registerDemoMaterial('DynamicWall', {
      fabric: {
        type: 'DynamicWall',
        uniforms: {
          color: new Cesium.Color(1.0, 0.0, 0.0, 0.8),
          image: Cesium.Material.DefaultImageId,
          time: -20,
        },
        source: glsl,
      },
      translucent: true,
    })

    const data = [
      [104.0185546875, 30.66235300961486],
      [104.01589393615723, 30.65652022496456],
      [104.029541015625, 30.65053940942565],
      [104.0397548675537, 30.65777541087788],
      [104.03829574584961, 30.66604446357028],
      [104.0255069732666, 30.667963963897005],
      [104.0185546875, 30.66235300961486],
    ]
    const coor = Array.prototype.concat.apply([], data)

    const datasouce = new Cesium.CustomDataSource('wall')
    await viewer.dataSources.add(datasouce)
    scope.own(() => {
      if (!viewer.isDestroyed()) viewer.dataSources.remove(datasouce, true)
    })
    scope.check()

    datasouce.entities.add({
      wall: {
        positions: Cesium.Cartesian3.fromDegreesArray(coor),
        maximumHeights: data.map(() => 200),
        //   minimunHeights: new Array(data.length).fill(0),

        // 动态
        material: new DynamicWallMaterialProperty(
          Cesium.Color.YELLOW,
          1500,
          import.meta.env.BASE_URL + 'demos/images/jt.png',
        ),
      },
    })

    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(104.02, 30.655, 5000),
    })

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

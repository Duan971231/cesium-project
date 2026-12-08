import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 6-1-1 Primitive · component/Six/Cesium6_1_1Primitive.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    // Primitive对象的自定义可视化，Cesium为其提供了Appearance和Material对象。
    // 其中，Material只负责片段着色器中材质部分的代码，
    // 而Appearance负责该Primitive整个Shader的代码，包括顶点着色器和片段着色器两个部分。
    // 可以理解为Appearance为Material之上的又一层封装，负责将Material赋给对应的Primitive对象。

    // Appearance中的属性值Materia的三种创建方式
    // 1、Material.fromType
    // 2、new Cesium.Material()
    // 3、fabric

    //   var appearance = new Cesium.MaterialAppearance();
    //   scope.primitives().add(
    //     new Cesium.Primitive({
    //       geometryInstances: instances,
    //       appearance: appearance,
    //     })
    //   );

    //   //  1、Material.fromType
    //   appearance.material = Cesium.Material.fromType('Color');
    //   appearance.material.uniforms.color = new Cesium.Color(1.0, 1.0, 0.0, 1.0);

    //   // 2、new Cesium.Material()
    //   appearance.material = new Cesium.Material();

    //   //  3、fabric
    //   appearance.material = new Cesium.Material({
    //     fabric: {
    //       type: 'Color',
    //       uniforms: {
    //         color: new Cesium.Color(1.0, 1.0, 0.0, 1.0),
    //       },
    //       source: fs,
    //     },
    //   });

    // const source = `czm_material czm_getMaterial(czm_materialInput materialInput)
    //           {
    //               czm_material material = czm_getDefaultMaterial(materialInput);
    //               vec2 st = materialInput.st;
    //               vec4 colorImage = texture(image, vec2(fract((st.s - speed * czm_frameNumber * 0.001)), st.t));
    //               material.alpha = colorImage.a * color.a;
    //               material.diffuse = color.rgb;
    //               return material;
    //       }`;
    const source = `
czm_material czm_getMaterial(czm_materialInput materialInput)
{
    czm_material material = czm_getDefaultMaterial(materialInput);
    vec2 st = materialInput.st;
    
    // 基础红色
    vec3 red = vec3(1.0, 0.0, 0.0);
    vec3 yellow = vec3(1.0, 1.0, 0.0);
    
    // 创建流动的黄色条纹
    float time = czm_frameNumber * 0.001 * speed;
    float stripe = sin((st.s - time) * 20.0) * 0.5 + 0.5; // 正弦波条纹
    
    // 增强对比度，让条纹更明显
    stripe = pow(stripe, 10.0);
    
    // 根据垂直位置调整（可选：让条纹在垂直方向渐变）
    // float verticalFade = smoothstep(0.3, 0.7, st.t); // 中间最亮，上下渐暗
    
    // 混合颜色
    material.diffuse = mix(red, yellow, stripe );
    material.alpha = color.a;
    
    return material;
}`

    const material = new Cesium.Material({
      fabric: {
        uniforms: {
          color: Cesium.Color.fromCssColorString('#7ffeff'),
          image: import.meta.env.BASE_URL + 'demos/images/line1.png',
          speed: 10,
        },
        source: source,
      },
      translucent: function () {
        return true
      },
    })

    const appearance = new Cesium.PolylineMaterialAppearance()
    appearance.material = material

    scope.primitives().add(
      new Cesium.Primitive({
        geometryInstances: new Cesium.GeometryInstance({
          geometry: new Cesium.PolylineGeometry({
            positions: Cesium.Cartesian3.fromDegreesArray([119, 27, 130, 25, 119, 25]),
            width: 5.0,
          }),
        }),
        appearance: appearance,
      }),
    )
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(124, 26, 1600000) })
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

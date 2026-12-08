import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 6-2-2 shadar_3DTiles动态 · component/Six/Cesium6_2_23DTiles2.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    // 深度监测
    viewer.scene.globe.depthTestAgainstTerrain = true
    const customShader = new Cesium.CustomShader({
      uniforms: {
        u_height: {
          type: Cesium.UniformType.FLOAT,
          value: 10.0,
        },
      },
      fragmentShaderText: `

                void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
                  float height = fsInput.attributes.positionMC.y;

                  vec3 lowColor = vec3(0.0, 0.0, 1.0); // 蓝色
                  vec3 highColor = vec3(1.0, 0.0, 0.0); // 红色
                  if(height > u_height){
                      material.diffuse = lowColor;
                  }else{
                    material.diffuse = highColor;
                  }

                }
            `,
    })

    const res = await Cesium.Cesium3DTileset.fromUrl(
      import.meta.env.BASE_URL + 'demos/tiles/tileset.json',
      {},
    )
    try {
      scope.check()
    } catch (error) {
      res.destroy()
      throw error
    }
    scope.own(() => {
      if (!customShader.isDestroyed()) customShader.destroy()
    })
    res.customShader = customShader
    scope.primitives().add(res)
    viewer.zoomTo(res)
    let height = 10
    const timer = window.setInterval(() => {
      height = height >= 100 ? 10 : height + 3
      customShader.setUniform('u_height', height)
    }, 100)
    scope.own(() => window.clearInterval(timer))

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

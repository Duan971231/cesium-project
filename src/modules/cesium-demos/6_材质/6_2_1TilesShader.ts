import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 6-2-1 shadar_3DTiles · component/Six/Cesium6_2_13DTiles.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    // 深度监测
    viewer.scene.globe.depthTestAgainstTerrain = true

    const customShader = new Cesium.CustomShader({
      vertexShaderText: `
                void vertexMain(VertexInput vsInput, inout czm_modelVertexOutput vsOutput) {
                    // vec3 position = vsInput.attributes.positionMC;
                    // position.y = position.y + 10.5;
                    // vsOutput.positionMC = position;
                }
            `,
      fragmentShaderText: `
                void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
                  float height = fsInput.attributes.positionMC.y;

                  vec3 lowColor = vec3(0.0, 0.0, 1.0); // 蓝色
                  vec3 highColor = vec3(1.0, 0.0, 0.0); // 红色

                //   material.diffuse = mix(lowColor, highColor, smoothstep(0.0, 200.0, height));

                  if(height > 30.0){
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

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

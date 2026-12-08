import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 6-2-3 shadar_3DTiles渐变 · component/Six/Cesium6_2_33DTiles3.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    // 深度监测
    viewer.scene.globe.depthTestAgainstTerrain = true

    const customShader = new Cesium.CustomShader({
      lightingModel: Cesium.LightingModel.UNLIT,
      fragmentShaderText: `
    void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
    
            float _baseHeight = 0.0; // 物体的基础高度，需要修改成一个合适的建筑基础高度
            float _heightRange = 60.0; // 高亮的范围(_baseHeight ~ _baseHeight + _heightRange) 默认是 0-60米
            float _glowRange = 300.0; // 光环的移动范围(高度)
            float vtxf_height = fsInput.attributes.positionMC.y-_baseHeight;
            float vtxf_a11 = fract(czm_frameNumber / 120.0) * 3.14159265 * 2.0;
            float vtxf_a12 = vtxf_height / _heightRange + sin(vtxf_a11) * 0.1;
            material.diffuse*= vec3(vtxf_a12, vtxf_a12, vtxf_a12);
            float vtxf_a13 = fract(czm_frameNumber / 360.0);
            float vtxf_h = clamp(vtxf_height / _glowRange, 0.0, 1.0);
            vtxf_a13 = abs(vtxf_a13 - 0.5) * 2.0;
            float vtxf_diff = step(0.005, abs(vtxf_h - vtxf_a13));
            material.diffuse += material.diffuse * (1.0 - vtxf_diff);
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
    res.customShader = customShader
    scope.primitives().add(res)
    viewer.zoomTo(res)
    // 渐变和光环由 czm_frameNumber 驱动，本例没有 u_height。
    scope.own(() => {
      if (!customShader.isDestroyed()) customShader.destroy()
    })

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

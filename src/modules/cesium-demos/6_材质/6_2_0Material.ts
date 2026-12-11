import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 6-2-0 材质入门 · component/Six/Cesium6_2_0Material.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()
    if (viewer.scene.globe.material?.type === 'ShanhaiDynamicOcean') {
      throw new Error('请先关闭动态水域，再运行地球材质示例。')
    }
    const old = viewer.scene.globe.material
    scope.own(() => {
      viewer.scene.globe.material = old
    })

    viewer.scene.globe.depthTestAgainstTerrain = true

    // 定义自定义材质
    const material = new Cesium.Material({
      fabric: {
        type: 'Custom',
        uniforms: {
          color: new Cesium.Color(1.0, 0.0, 0.0, 0.7), // 红色
        },
        source: `
        uniform vec4 color;
        czm_material czm_getMaterial(czm_materialInput materialInput) {
            czm_material material = czm_getDefaultMaterial(materialInput);
            material.diffuse = color.rgb;
            material.alpha = color.a;
            return material;
        }
    `,
      },
      translucent: true,
    })

    viewer.scene.globe.material = material

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

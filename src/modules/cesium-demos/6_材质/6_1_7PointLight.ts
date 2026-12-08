import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 6-1-7 点光源 · component/Six/Cesium6_1_7PointLight.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    viewer.scene.globe.depthTestAgainstTerrain = true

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
    const polit = scope.primitives().add(res)
    viewer.zoomTo(res)
    const lightPositionRed = Cesium.Cartesian3.fromDegrees(117.23585, 31.83864, 100)

    const lightPositionGreen = Cesium.Cartesian3.fromDegrees(117.21589, 31.840009, 100)

    const lightPositionBlue = Cesium.Cartesian3.fromDegrees(117.213929, 31.8500233, 100)

    const lightColorRed = new Cesium.Cartesian3(3.0, 0.0, 0.0)
    const lightColorGreen = new Cesium.Cartesian3(0.0, 3.0, 0.0)
    const lightColorBlue = new Cesium.Cartesian3(1.0, 3.0, 3.0)

    const lightRadius = 7000.0

    polit.customShader = new Cesium.CustomShader({
      mode: Cesium.CustomShaderMode.REPLACE_MATERIAL,
      lightingModel: Cesium.LightingModel.UNLIT,
      uniforms: {
        u_lightPositionRed: {
          type: Cesium.UniformType.VEC3,
          value: lightPositionRed,
        },
        u_lightPositionGreen: {
          type: Cesium.UniformType.VEC3,
          value: lightPositionGreen,
        },
        u_lightPositionBlue: {
          type: Cesium.UniformType.VEC3,
          value: lightPositionBlue,
        },

        u_lightColorRed: {
          type: Cesium.UniformType.VEC3,
          value: lightColorRed,
        },
        u_lightColorGreen: {
          type: Cesium.UniformType.VEC3,
          value: lightColorGreen,
        },
        u_lightColorBlue: {
          type: Cesium.UniformType.VEC3,
          value: lightColorBlue,
        },

        u_lightRadius: {
          type: Cesium.UniformType.FLOAT,
          value: lightRadius,
        },
      },
      fragmentShaderText: `
          void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
            vec3 positionWC = (czm_model * vec4(fsInput.attributes.positionMC, 1.0)).xyz;
            vec3 normalEC = normalize(fsInput.attributes.normalEC);
            vec3 totalLight = vec3(0.0);
            // 计算红色光源
            vec3 lightDirRed = u_lightPositionRed - positionWC;
            float distanceRed = length(lightDirRed);
            vec3 lightDirectionRed = normalize(lightDirRed);
            float diffuseFactorRed = max(dot(normalEC, lightDirectionRed), 0.9);
            vec3 diffuseRed = diffuseFactorRed * u_lightColorRed;
            float distanceFactorRed = clamp(distanceRed / u_lightRadius, 0.2, 1.0);
            // 修改为你提供的颜色
            vec3 customRedColor = vec3(0.0, 0.1, 0.3); // 自定义颜色：#3C96FA (RGB)
            // 如果在光源范围外，设置渐变颜色
            vec3 mixedColorRed = mix(customRedColor, diffuseRed, 1.0 - distanceFactorRed); // 从蓝色到红色的渐变
            totalLight += mixedColorRed;
            // 计算绿色光源
            vec3 lightDirGreen = u_lightPositionGreen - positionWC;
            float distanceGreen = length(lightDirGreen);
            vec3 lightDirectionGreen = normalize(lightDirGreen);
            float diffuseFactorGreen = max(dot(normalEC, lightDirectionGreen), 0.9);
            vec3 diffuseGreen = diffuseFactorGreen * u_lightColorGreen;
            float distanceFactorGreen = clamp(distanceGreen / u_lightRadius, 0.2, 1.0);
            // 修改为你提供的颜色
            vec3 customGreenColor = vec3(0,0.1,0.3); // 自定义颜色：#3C96FA (RGB)
            // 如果在光源范围外，设置渐变颜色
            vec3 mixedColorGreen = mix(customGreenColor, diffuseGreen, 1.0 - distanceFactorGreen); // 从蓝色到红色的渐变
            totalLight += mixedColorGreen;
            // 计算蓝色光源
            vec3 lightDirBlue = u_lightPositionBlue - positionWC;
            float distanceBlue = length(lightDirBlue);
            vec3 lightDirectionBlue = normalize(lightDirBlue);
            float diffuseFactorBlue = max(dot(normalEC, lightDirectionBlue), 0.9);
            vec3 diffuseBlue = diffuseFactorBlue * u_lightColorBlue;
            float distanceFactorBlue = clamp(distanceBlue / u_lightRadius, 0.2, 1.0);
            // 修改为你提供的颜色
            vec3 customBlueColor = vec3(0,0.1,0.3); // 自定义颜色：#3C96FA (RGB)
            // 如果在光源范围外，设置渐变颜色
            vec3 mixedColorBlue = mix(customBlueColor, diffuseBlue, 1.0 - distanceFactorBlue); // 从蓝色到红色的渐变
            totalLight += mixedColorBlue;
            material.diffuse = totalLight;
            // 计算光环效果（保持原样）
            float _baseHeight = -10.0;
            float _heightRange = 100.0;
            float _glowRange = 300.0;
            float vtxf_height = fsInput.attributes.positionMC.z - _baseHeight;
            float vtxf_a11 = fract(czm_frameNumber / 100.0) * 3.14159265 * 2.0;
            float vtxf_a12 = vtxf_height / _heightRange + sin(vtxf_a11) * 0.1;
            material.diffuse *= vec3(vtxf_a12, vtxf_a12, vtxf_a12);
            float vtxf_a13 = fract(czm_frameNumber / 360.0);
            float vtxf_h = clamp(vtxf_height / _glowRange, 0.0, 1.0);
            vtxf_a13 = abs(vtxf_a13 - 0.5) * 2.0;
            float vtxf_diff = step(0.005, abs(vtxf_h - vtxf_a13));
            material.diffuse += material.diffuse * (1.0 - vtxf_diff);
          }`,
    })

    //

    const shader = polit.customShader
    scope.own(() => {
      if (shader && !shader.isDestroyed()) shader.destroy()
    })
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

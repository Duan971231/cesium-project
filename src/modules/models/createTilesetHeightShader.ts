import { CustomShader, LightingModel, UniformType } from 'cesium'

export function createTilesetHeightShader(height = 60) {
  if (!Number.isFinite(height) || height <= 0) throw new RangeError('渐变高度必须大于零。')
  return new CustomShader({
    lightingModel: LightingModel.UNLIT,
    uniforms: {
      u_height: { type: UniformType.FLOAT, value: height },
      u_time: { type: UniformType.FLOAT, value: 0 },
    },
    fragmentShaderText: `void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
      float height = fsInput.attributes.positionMC.y;
      float brightness = height / u_height + sin(u_time * czm_pi) * 0.1;
      float phase = abs(fract(u_time / 6.0) - 0.5) * 2.0;
      float band = 1.0 - step(0.005, abs(clamp(height / 300.0, 0.0, 1.0) - phase));
      material.diffuse *= max(brightness, 0.0) * (1.0 + band);
    }`,
  })
}

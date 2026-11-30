import {
  type Cartesian3,
  Color,
  GeometryInstance,
  Material,
  MaterialAppearance,
  Primitive,
  type Scene,
  WallGeometry,
} from 'cesium'

import { attachAnimatedMaterial } from './attachAnimatedMaterial'

interface DynamicWallOptions {
  positions: Cartesian3[]
  minimumHeights?: number[]
  maximumHeights?: number[]
  color?: Color
  speed?: number
  texture?: string
}

export function createDynamicWall(
  scene: Scene,
  {
    positions,
    minimumHeights,
    maximumHeights,
    color = Color.AQUAMARINE,
    speed = 1,
    texture,
  }: DynamicWallOptions,
) {
  const material = new Material({
    translucent: true,
    fabric: texture
      ? {
          uniforms: { color, image: texture, time: 0 },
          source: `czm_material czm_getMaterial(czm_materialInput materialInput) {
        czm_material material = czm_getDefaultMaterial(materialInput);
        vec2 st = materialInput.st;
        vec4 imageColor = texture(image, vec2(fract(23.0 * st.s + time), fract(st.t)));
        material.diffuse = imageColor.rgb;
        material.alpha = imageColor.a * color.a;
        material.emission = czm_gammaCorrect(vec4(imageColor.rgb + color.rgb, 1.0)).rgb;
        return material;
      }`,
        }
      : {
          uniforms: { effectColor: color, time: 0 },
          source: `czm_material czm_getMaterial(czm_materialInput materialInput) {
        czm_material m = czm_getDefaultMaterial(materialInput);
        float wave = pow(0.5 + 0.5 * sin(6.28318 * (materialInput.st.t * 2.0 - time)), 5.0);
        m.diffuse = effectColor.rgb;
        m.emission = effectColor.rgb * wave * 0.25;
        m.alpha = effectColor.a * (1.0 - materialInput.st.t * 0.75) * (0.23 + wave * 0.52);
        return m;
      }`,
        },
  })
  const appearance = new MaterialAppearance({
    material,
    materialSupport: MaterialAppearance.MaterialSupport.TEXTURED,
    flat: true,
    faceForward: true,
  })
  const primitive = new Primitive({
    geometryInstances: new GeometryInstance({
      geometry: new WallGeometry({
        positions,
        ...(minimumHeights ? { minimumHeights } : {}),
        ...(maximumHeights ? { maximumHeights } : {}),
        vertexFormat: appearance.vertexFormat,
      }),
    }),
    appearance,
  })
  return attachAnimatedMaterial(scene, primitive, material, speed)
}

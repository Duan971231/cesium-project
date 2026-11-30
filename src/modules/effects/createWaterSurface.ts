import {
  type Cartesian3,
  Color,
  EllipsoidSurfaceAppearance,
  GeometryInstance,
  Material,
  PolygonGeometry,
  PolygonHierarchy,
  Primitive,
  type Scene,
} from 'cesium'

import { attachAnimatedMaterial } from './attachAnimatedMaterial'

interface WaterSurfaceOptions {
  positions: Cartesian3[]
  height: number
  color?: Color
  speed?: number
  frequency?: number
}

export function createWaterSurface(
  scene: Scene,
  {
    positions,
    height,
    color = Color.fromCssColorString('#278cbe').withAlpha(0.8),
    speed = 0.75,
    frequency = 72,
  }: WaterSurfaceOptions,
) {
  const material = new Material({
    translucent: true,
    fabric: {
      uniforms: { effectColor: color, time: 0, frequency },
      source: `czm_material czm_getMaterial(czm_materialInput materialInput) {
        czm_material m = czm_getDefaultMaterial(materialInput);
        vec2 p = materialInput.st * frequency;
        float wave = sin(p.x + 0.6 * p.y + time * 2.0) + 0.65 * sin(p.y * 1.7 - p.x * 0.4 - time * 2.4);
        float crest = pow(max(0.0, wave / 1.65), 5.0);
        m.diffuse = mix(effectColor.rgb * 0.76, effectColor.rgb, crest);
        m.emission = vec3(0.2, 0.42, 0.49) * crest * 0.55;
        m.alpha = effectColor.a;
        return m;
      }`,
    },
  })
  const primitive = new Primitive({
    geometryInstances: new GeometryInstance({
      geometry: new PolygonGeometry({
        polygonHierarchy: new PolygonHierarchy(positions),
        height,
        vertexFormat: EllipsoidSurfaceAppearance.VERTEX_FORMAT,
      }),
    }),
    appearance: new EllipsoidSurfaceAppearance({ material, aboveGround: true, flat: true }),
  })
  return attachAnimatedMaterial(scene, primitive, material, speed)
}

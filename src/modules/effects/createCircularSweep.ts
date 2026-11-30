import {
  type Cartesian3,
  Color,
  EllipseGeometry,
  EllipsoidSurfaceAppearance,
  GeometryInstance,
  Material,
  Primitive,
  type Scene,
} from 'cesium'

import { attachAnimatedMaterial } from './attachAnimatedMaterial'

export function createCircularSweep(
  scene: Scene,
  center: Cartesian3,
  radius: number,
  color = Color.AQUAMARINE,
  speed = 0.4,
  height = 0,
) {
  const material = new Material({
    translucent: true,
    fabric: {
      uniforms: { effectColor: color, time: 0 },
      source: `czm_material czm_getMaterial(czm_materialInput materialInput) {
        czm_material m = czm_getDefaultMaterial(materialInput);
        vec2 p = materialInput.st * 2.0 - 1.0;
        float r = length(p);
        float angle = atan(p.y, p.x + 0.00001) / 6.283185;
        float glow = pow(1.0 - fract(time - angle), 7.0);
        float rings = 1.0 - smoothstep(0.025, 0.08, abs(fract(r * 4.0 + 0.5) - 0.5));
        m.diffuse = effectColor.rgb;
        m.emission = glow * effectColor.rgb * 0.5;
        m.alpha = effectColor.a * (glow * 0.6 + rings * 0.34 + 0.06);
        return m;
      }`,
    },
  })
  const primitive = new Primitive({
    geometryInstances: new GeometryInstance({
      geometry: new EllipseGeometry({
        center,
        semiMajorAxis: radius,
        semiMinorAxis: radius,
        height,
        vertexFormat: EllipsoidSurfaceAppearance.VERTEX_FORMAT,
      }),
    }),
    appearance: new EllipsoidSurfaceAppearance({ material, aboveGround: true, flat: true }),
  })
  return attachAnimatedMaterial(scene, primitive, material, speed)
}

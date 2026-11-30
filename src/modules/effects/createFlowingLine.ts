import {
  type Cartesian3,
  Color,
  GeometryInstance,
  Material,
  PolylineGeometry,
  PolylineMaterialAppearance,
  Primitive,
  type Scene,
} from 'cesium'

import { attachAnimatedMaterial } from './attachAnimatedMaterial'

interface FlowingLineOptions {
  positions: Cartesian3[]
  color?: Color
  width?: number
  speed?: number
  repeats?: number
}

export function createFlowingLine(
  scene: Scene,
  { positions, color = Color.SKYBLUE, width = 5, speed = 1, repeats = 3 }: FlowingLineOptions,
) {
  const material = new Material({
    translucent: true,
    fabric: {
      uniforms: { effectColor: color, time: 0, repeats },
      source: `czm_material czm_getMaterial(czm_materialInput materialInput) {
        czm_material m = czm_getDefaultMaterial(materialInput);
        float phase = fract(materialInput.st.s * repeats - time);
        float glow = smoothstep(0.40, 0.93, phase) * (1.0 - smoothstep(0.96, 1.0, phase));
        m.diffuse = effectColor.rgb;
        m.emission = effectColor.rgb * glow * 0.40;
        m.alpha = effectColor.a * mix(0.22, 1.0, glow);
        return m;
      }`,
    },
  })
  const primitive = new Primitive({
    geometryInstances: new GeometryInstance({
      geometry: new PolylineGeometry({
        positions,
        width,
        vertexFormat: PolylineMaterialAppearance.VERTEX_FORMAT,
      }),
    }),
    appearance: new PolylineMaterialAppearance({ material }),
  })
  return attachAnimatedMaterial(scene, primitive, material, speed)
}

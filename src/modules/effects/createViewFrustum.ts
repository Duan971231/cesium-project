import {
  type Cartesian3,
  Color,
  ColorGeometryInstanceAttribute,
  FrustumGeometry,
  FrustumOutlineGeometry,
  GeometryInstance,
  PerInstanceColorAppearance,
  type PerspectiveFrustum,
  Primitive,
  type Quaternion,
  type Scene,
} from 'cesium'

import { attachPrimitive } from '@/modules/map/attachPrimitive'

interface ViewFrustumOptions {
  frustum: PerspectiveFrustum
  origin: Cartesian3
  orientation: Quaternion
  color?: Color
  outlineColor?: Color
  fillOpacity?: number
}

export function createViewFrustum(
  scene: Scene,
  {
    frustum,
    origin,
    orientation,
    color = Color.SKYBLUE,
    outlineColor = color,
    fillOpacity = 0.15,
  }: ViewFrustumOptions,
) {
  const options = { frustum, origin, orientation }
  const surface = attachPrimitive(
    scene,
    new Primitive({
      geometryInstances: new GeometryInstance({
        geometry: new FrustumGeometry({
          ...options,
          vertexFormat: PerInstanceColorAppearance.FLAT_VERTEX_FORMAT,
        }),
        attributes: {
          color: ColorGeometryInstanceAttribute.fromColor(color.withAlpha(fillOpacity)),
        },
      }),
      appearance: new PerInstanceColorAppearance({ flat: true, translucent: true, closed: false }),
      asynchronous: false,
    }),
  )
  const outline = attachPrimitive(
    scene,
    new Primitive({
      geometryInstances: new GeometryInstance({
        geometry: new FrustumOutlineGeometry(options),
        attributes: { color: ColorGeometryInstanceAttribute.fromColor(outlineColor) },
      }),
      appearance: new PerInstanceColorAppearance({ flat: true, translucent: true }),
      asynchronous: false,
    }),
  )
  return {
    destroy() {
      outline.destroy()
      surface.destroy()
    },
  }
}

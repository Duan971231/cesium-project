import {
  Cartesian3,
  Color,
  GeometryInstance,
  GroundPolylineGeometry,
  GroundPolylinePrimitive,
  Material,
  Matrix4,
  PolylineMaterialAppearance,
  type Scene,
  Transforms,
} from 'cesium'

import { attachPrimitive } from './attachPrimitive'

export function createHexGrid(
  scene: Scene,
  center: Cartesian3,
  radius: number,
  rings = 2,
  color = Color.AQUAMARINE,
) {
  if (
    !Number.isFinite(radius) ||
    radius <= 0 ||
    !Number.isInteger(rings) ||
    rings < 0 ||
    rings > 30
  ) {
    throw new RangeError('请使用有效的六边形尺寸和网格圈数。')
  }
  const frame = Transforms.eastNorthUpToFixedFrame(center)
  const ellipsoid = scene.ellipsoid
  const scratch = new Cartesian3()
  const instances: GeometryInstance[] = []
  for (let q = -rings; q <= rings; q++) {
    const first = Math.max(-rings, -q - rings)
    const last = Math.min(rings, -q + rings)
    for (let r = first; r <= last; r++) {
      const x = radius * Math.sqrt(3) * (q + r / 2)
      const y = radius * 1.5 * r
      const positions = Array.from({ length: 6 }, (_, index) => {
        const angle = ((index + 0.5) * Math.PI) / 3
        const offset = new Cartesian3(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 0)
        return ellipsoid.scaleToGeodeticSurface(
          Matrix4.multiplyByPoint(frame, offset, scratch),
          new Cartesian3(),
        )!
      })
      instances.push(
        new GeometryInstance({
          geometry: new GroundPolylineGeometry({ positions, loop: true, width: 1.5 }),
        }),
      )
    }
  }
  return attachPrimitive(
    scene,
    new GroundPolylinePrimitive({
      geometryInstances: instances,
      appearance: new PolylineMaterialAppearance({
        material: Material.fromType('Color', { color }),
      }),
    }),
  )
}

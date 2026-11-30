import {
  type Cartesian3,
  ClippingPolygon,
  ClippingPolygonCollection,
  Color,
  PolygonHierarchy,
  type Viewer,
} from 'cesium'

interface TerrainExcavationOptions {
  positions: Cartesian3[]
  edgeHeights: number[]
  floorHeight: number
  color?: Color
}

export function createTerrainExcavation(
  viewer: Viewer,
  { positions, edgeHeights, floorHeight, color = Color.SANDYBROWN }: TerrainExcavationOptions,
) {
  const { scene } = viewer
  const globe: { clippingPolygons: ClippingPolygonCollection | undefined } = scene.globe
  if (!globe || !ClippingPolygonCollection.isSupported(scene))
    throw new Error('此场景不支持地形裁切。')
  if (globe.clippingPolygons) throw new Error('场景已有地形裁切，请先释放原裁切对象。')
  if (
    positions.length < 3 ||
    edgeHeights.length !== positions.length ||
    !Number.isFinite(floorHeight) ||
    edgeHeights.some((height) => !Number.isFinite(height) || height <= floorHeight)
  ) {
    throw new RangeError('请提供闭合区域、对应边缘高程及低于边缘的底面高度。')
  }
  const clipping = new ClippingPolygonCollection({ polygons: [new ClippingPolygon({ positions })] })
  const closed = [...positions, positions[0]!]
  const wall = viewer.entities.add({
    wall: {
      positions: closed,
      maximumHeights: [...edgeHeights, edgeHeights[0]!],
      minimumHeights: closed.map(() => floorHeight),
      material: color.withAlpha(0.9),
    },
  })
  const floor = viewer.entities.add({
    polygon: {
      hierarchy: new PolygonHierarchy(positions),
      height: floorHeight,
      material: color.darken(0.3, new Color()),
    },
  })
  globe.clippingPolygons = clipping
  scene.requestRender()
  return {
    destroy() {
      if (viewer.isDestroyed()) return
      if (globe.clippingPolygons === clipping) globe.clippingPolygons = undefined
      viewer.entities.remove(wall)
      viewer.entities.remove(floor)
      scene.requestRender()
    },
  }
}

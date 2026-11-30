import {
  Cartesian2,
  Color,
  type Entity,
  type EntityCluster,
  type Scene,
  VerticalOrigin,
} from 'cesium'

export interface PointClusterOptions {
  pixelRange?: number
  minimumClusterSize?: number
  color?: Color
  levels?: readonly { count: number; size: number; color: Color }[]
  onCluster?: (entities: Entity[]) => void
}

export function createPointCluster(
  scene: Scene,
  clustering: EntityCluster,
  {
    pixelRange = 42,
    minimumClusterSize = 3,
    color = Color.SKYBLUE,
    levels,
    onCluster,
  }: PointClusterOptions = {},
) {
  const original = {
    enabled: clustering.enabled,
    pixelRange: clustering.pixelRange,
    minimumClusterSize: clustering.minimumClusterSize,
  }
  const removeStyle = clustering.clusterEvent.addEventListener((entities, cluster) => {
    const level = levels?.find(({ count }) => entities.length >= count)
    cluster.billboard.show = false
    cluster.point.show = true
    cluster.point.pixelSize = level?.size ?? Math.min(44, 23 + Math.sqrt(entities.length) * 2)
    cluster.point.color = level?.color ?? color
    cluster.point.outlineColor = Color.WHITE
    cluster.point.outlineWidth = 1
    cluster.label.show = true
    cluster.label.text = String(entities.length)
    cluster.label.font = 'bold 12px sans-serif'
    cluster.label.fillColor = Color.fromCssColorString('#102033')
    cluster.label.showBackground = false
    cluster.label.verticalOrigin = VerticalOrigin.CENTER
    cluster.label.pixelOffset = Cartesian2.ZERO
    onCluster?.(entities)
  })
  clustering.pixelRange = pixelRange
  clustering.minimumClusterSize = minimumClusterSize
  clustering.enabled = true
  scene.requestRender()
  let destroyed = false
  return {
    setEnabled(enabled: boolean) {
      if (destroyed || scene.isDestroyed()) return
      clustering.enabled = enabled
      scene.requestRender()
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      removeStyle()
      if (scene.isDestroyed()) return
      Object.assign(clustering, original)
      scene.requestRender()
    },
  }
}

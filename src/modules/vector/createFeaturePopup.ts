import {
  Cartesian2,
  Entity,
  type Scene,
  ScreenSpaceEventHandler,
  ScreenSpaceEventType,
} from 'cesium'

export interface FeaturePopupSelection {
  entity: Entity
  position: Cartesian2
}

interface FeaturePopupOptions {
  accepts: (entity: Entity) => boolean
  onChange: (selection: FeaturePopupSelection | null) => void
}

export function createFeaturePopup(scene: Scene, { accepts, onChange }: FeaturePopupOptions) {
  const handler = new ScreenSpaceEventHandler(scene.canvas)
  let selected = false
  let destroyed = false

  function clear() {
    if (!selected) return
    selected = false
    onChange(null)
  }

  // The popup uses the click's screen position, so close it when the view moves.
  const removeMoveStart = scene.camera.moveStart.addEventListener(clear)
  const removeMorphStart = scene.morphStart.addEventListener(clear)

  const pickFeature: ScreenSpaceEventHandler.PositionedEventCallback = ({ position }) => {
    const picked = scene.pick(position) as { id?: unknown } | undefined
    const entity = picked?.id
    if (!(entity instanceof Entity) || !entity.isShowing || !accepts(entity)) {
      clear()
      return
    }

    selected = true
    onChange({ entity, position: Cartesian2.clone(position) })
  }
  handler.setInputAction(pickFeature, ScreenSpaceEventType.LEFT_CLICK)

  return {
    clear,
    destroy() {
      if (destroyed) return
      destroyed = true
      handler.destroy()
      removeMoveStart()
      removeMorphStart()
      clear()
    },
  }
}

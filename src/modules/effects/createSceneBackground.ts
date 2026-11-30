import { type Color, type Scene, SkyBox } from 'cesium'

interface SceneBackgroundOptions {
  color?: Color
  sources?: NonNullable<ConstructorParameters<typeof SkyBox>[0]>['sources']
  hideAtmosphere?: boolean
}

export function createSceneBackground(
  scene: Scene,
  { color, sources, hideAtmosphere = false }: SceneBackgroundOptions,
) {
  const originalColor = scene.backgroundColor
  const originalSky = scene.skyBox
  const originalSkyVisibility = originalSky?.show
  const atmosphere = scene.skyAtmosphere
  const originalAtmosphere = atmosphere?.show
  const sky = sources ? new SkyBox({ sources }) : undefined
  if (color) scene.backgroundColor = color
  if (sky) scene.skyBox = sky
  else if (color && originalSky) originalSky.show = false
  if (hideAtmosphere && atmosphere) atmosphere.show = false
  scene.requestRender()
  let destroyed = false
  return {
    destroy() {
      if (destroyed) return
      destroyed = true
      if (scene.isDestroyed()) return
      if (color && scene.backgroundColor === color) scene.backgroundColor = originalColor
      if (sky && scene.skyBox === sky) scene.skyBox = originalSky
      if (!sky && color && originalSky && originalSkyVisibility !== undefined && !originalSky.show)
        originalSky.show = originalSkyVisibility
      if (hideAtmosphere && atmosphere && originalAtmosphere !== undefined && !atmosphere.show)
        atmosphere.show = originalAtmosphere
      if (sky && !sky.isDestroyed()) sky.destroy()
      scene.requestRender()
    },
  }
}

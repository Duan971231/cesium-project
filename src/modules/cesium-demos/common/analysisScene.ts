import * as Cesium from 'cesium'

import type { demoScope } from './demoScope'

// 分析示例共享当前底图，已有地形优先。仅恢复本次接管的场景状态。
export async function analysisScene(
  viewer: Cesium.Viewer,
  scope: ReturnType<typeof demoScope>,
  terrain: boolean,
) {
  const { scene, camera } = viewer
  const depth = scene.globe.depthTestAgainstTerrain,
    render = scene.requestRenderMode
  const destination = camera.positionWC.clone(),
    direction = camera.directionWC.clone(),
    up = camera.upWC.clone()
  scope.own(() => {
    if (viewer.isDestroyed()) return
    scene.globe.depthTestAgainstTerrain = depth
    scene.requestRenderMode = render
    if (scene.mode === Cesium.SceneMode.SCENE3D)
      camera.setView({ destination, orientation: { direction, up } })
  })
  const previous = viewer.terrainProvider
  if (terrain && previous instanceof Cesium.EllipsoidTerrainProvider) {
    const provider = await Cesium.CesiumTerrainProvider.fromUrl(
      import.meta.env['VITE_DEMO_TERRAIN_URL'] || 'https://data.mars3d.cn/terrain',
      { requestWaterMask: true, requestVertexNormals: true },
    )
    scope.check()
    if (viewer.terrainProvider === previous) {
      viewer.terrainProvider = provider
      scope.own(() => {
        if (!viewer.isDestroyed() && viewer.terrainProvider === provider)
          viewer.terrainProvider = previous
      })
    }
  }
  scope.check()
  scene.globe.depthTestAgainstTerrain = true
  scene.requestRenderMode = false
}

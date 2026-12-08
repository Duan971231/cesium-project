import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 5-1-5 二三维切换 · component/Five/Cesium5_1_5Change2D3D.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()
    const scene = viewer.scene,
      mode = scene.mode
    scope.own(() => {
      scene.completeMorph()
      if (mode === Cesium.SceneMode.SCENE2D) scene.morphTo2D(0)
      else if (mode === Cesium.SceneMode.COLUMBUS_VIEW) scene.morphToColumbusView(0)
      else scene.morphTo3D(0)
    })
    function later(fn: () => void, ms: number) {
      const timer = window.setTimeout(fn, ms)
      scope.own(() => window.clearTimeout(timer))
    }

    later(() => {
      viewer.scene.morphTo2D(3)
    }, 6000)
    later(() => {
      viewer.scene.morphTo3D(3)
    }, 3000)
    later(() => {
      viewer.scene.morphToColumbusView(3)
    }, 9000)

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

interface SkyBoxImageSources {
  positiveX: string
  negativeX: string
  positiveY: string
  negativeY: string
  positiveZ: string
  negativeZ: string
}
export class SkyBox {
  viewer: Cesium.Viewer
  constructor(viewer: Cesium.Viewer) {
    this.viewer = viewer
  }

  customSkyBox(skyBoxSource: SkyBoxImageSources) {
    this.viewer.scene.skyBox = new Cesium.SkyBox({
      sources: skyBoxSource,
    })
  }
}

/** 5-1-3 天空盒 · component/Five/Cesium5_1_3SkyBox.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()
    const old = viewer.scene.skyBox

    viewer.scene.globe.depthTestAgainstTerrain = true

    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(-95.166493, 39.9060534, 20000000),
    })

    const skyBoxState = new SkyBox(viewer)
    skyBoxState.customSkyBox({
      positiveX: import.meta.env.BASE_URL + 'demos/SkyBox/tycho2t3_80_px.jpg',
      negativeX: import.meta.env.BASE_URL + 'demos/SkyBox/tycho2t3_80_mx.jpg',
      positiveY: import.meta.env.BASE_URL + 'demos/SkyBox/tycho2t3_80_py.jpg',
      negativeY: import.meta.env.BASE_URL + 'demos/SkyBox/tycho2t3_80_my.jpg',
      positiveZ: import.meta.env.BASE_URL + 'demos/SkyBox/tycho2t3_80_pz.jpg',
      negativeZ: import.meta.env.BASE_URL + 'demos/SkyBox/tycho2t3_80_mz.jpg',
    })
    const box = viewer.scene.skyBox
    scope.own(() => {
      if (viewer.scene.skyBox === box) viewer.scene.skyBox = old
      if (box && !box.isDestroyed()) box.destroy()
    })
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

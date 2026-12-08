import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 6-3-1 Polyline · component/Six/Cesium6_3_1Polyline.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    // 贴地
    const entity = scope.addEntity({
      polyline: {
        positions: Cesium.Cartesian3.fromDegreesArray([117, 35, 100, 35, 120, 45]),
        width: 10,
        clampToGround: true, //贴地画线
      },
    })

    const polyline = entity.polyline
    if (!polyline) throw new Error('缺少 polyline 图形')

    // 1、PolylineDashMaterialProperty --虚线材质
    //   polyline.material = new Cesium.PolylineDashMaterialProperty({
    //     color: Cesium.Color.CYAN,
    //   });

    // 2、 // PolylineGlowMaterialProperty --发光材质
    // polyline.material = new Cesium.PolylineGlowMaterialProperty({
    //     glowPower: 0.8,
    //     taperPower: 0.5,
    //     color: Cesium.Color.CYAN,
    // });

    // 3、PolylineOutlineMaterialProperty --描边材质
    //   polyline.material = new Cesium.PolylineOutlineMaterialProperty({
    //     color: Cesium.Color.CYAN,
    //     outlineColor: Cesium.Color.RED,
    //     outlineWidth: 2,
    //   });

    // 4、PolylineArrowMaterialProperty --箭头材质
    polyline.material = new Cesium.PolylineArrowMaterialProperty(Cesium.Color.CYAN)
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(110, 40, 3200000) })
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

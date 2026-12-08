import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 6-3-0 Polygon · component/Six/Cesium6_3_0Polygon.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    const entity = scope.addEntity({
      polygon: {
        hierarchy: Cesium.Cartesian3.fromDegreesArray([
          115.0, 37.0, 115.0, 32.0, 102.0, 31.0, 102.0, 35.0,
        ]),
      },
    })

    const polygon = entity.polygon
    if (!polygon) throw new Error('缺少 polygon 图形')

    // 1、ColorMaterialProperty --颜色材质
    //   polygon.material = Cesium.Color.RED;

    // 2、ImageMaterialProperty --图片材质
    //   polygon.material = new Cesium.ImageMaterialProperty({
    //     image: import.meta.env.BASE_URL+'demos/images/icon.png',
    //     repeat: new Cesium.Cartesian2(10, 5),
    //     transparent: true,
    //   });

    // 3、GridMaterialProperty --网格材质
    //   polygon.material = new Cesium.GridMaterialProperty({
    //     color: Cesium.Color.BLUE,
    //     cellAlpha: 0.1,
    //     lineCount: new Cesium.Cartesian2(8, 8),
    //     lineThickness: new Cesium.Cartesian2(1.0, 1.0),
    //     lineOffset: new Cesium.Cartesian2(0.0, 0.0),
    //   });

    // 4、StripeMaterialProperty --条纹材质
    //   polygon.material = new Cesium.StripeMaterialProperty({
    //     evenColor: Cesium.Color.WHITE,
    //     oddColor: Cesium.Color.RED,
    //     repeat: 32,
    //     offset: 20,
    //     orientation: Cesium.StripeOrientation.VERTICAL,
    //   });

    // 5、CheckerboardMaterialProperty --棋盘格材质
    //   polygon.material = new Cesium.CheckerboardMaterialProperty({
    //       evenColor: Cesium.Color.WHITE,
    //       oddColor: Cesium.Color.BLUE,
    //       repeat: new Cesium.Cartesian2(10, 10),
    //   });
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(109, 34, 2200000) })
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

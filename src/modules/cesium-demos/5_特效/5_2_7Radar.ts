import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/** 5-2-7 雷达扫描 · component/Five/Cesium5_2_7Radar.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    let rotation = 0 //纹理旋转角度
    const amount = 4 //旋转变化量
    const rader = {
      position: Cesium.Cartesian3.fromDegrees(114.40372, 30.52252),
      ellipse: {
        semiMajorAxis: 300.0,
        semiMinorAxis: 300.0,
        //指定材质
        // -------------------自己可以调整png------------------------
        material: new Cesium.ImageMaterialProperty({
          image: import.meta.env.BASE_URL + 'demos/images/color.png',
          color: new Cesium.Color(1.0, 0.0, 0.0, 0.7),
        }),
        // 不设置高度则无法渲染外框线
        height: 0.0,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        //外边框
        outline: true,
        outlineWidth: 2,
        outlineColor: new Cesium.Color(1.0, 1.0, 0.0, 1.0),

        //纹理旋转角度通过CallbackProperty回调
        stRotation: new Cesium.CallbackProperty(function () {
          rotation += amount
          if (rotation >= 360 || rotation <= -360) {
            rotation = 0
          }
          //度数转弧度
          return Cesium.Math.toRadians(rotation)
        }, false),
      },
    }
    //将rader添加进entity集合
    scope.addEntity(rader)

    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(114.40372, 30.52252, 2000),
    })

    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

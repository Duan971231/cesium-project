import * as Cesium from 'cesium'
import { ElMessage } from 'element-plus'

import { demoScope } from '../common/demoScope'

/** 2-5-5 点击子节点 · 原文件 component/Two/Model/Cesium2_5_5ChildNode.vue */
export default function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    // 使用汽车模型演示节点拾取。原示例直接访问私有 _name，空白处点击会报错。
    const position = Cesium.Cartesian3.fromDegrees(120, 30, 1000)
    const orientation = Cesium.Transforms.headingPitchRollQuaternion(
      position,
      new Cesium.HeadingPitchRoll(0, 0, 0),
    )
    const entity = scope.addEntity({
      position,
      orientation,
      model: {
        uri: import.meta.env.BASE_URL + 'demos/glb/car.glb',
        scale: 5,
        minimumPixelSize: 150,
      },
    })
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(120, 30, 1300) })
    const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas)
    scope.own(() => handler.destroy())
    handler.setInputAction((click: Cesium.ScreenSpaceEventHandler.PositionedEvent) => {
      const picked = viewer.scene.pick(click.position)
      if (picked?.id !== entity) return
      ElMessage.info(picked.detail?.node?.name || '该节点未命名')
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK)
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

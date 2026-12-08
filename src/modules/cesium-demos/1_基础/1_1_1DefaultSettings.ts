import * as Cesium from 'cesium'

/** 1-1-1 默认设置 · 原文件 component/One/Cesium1_1_1.vue
 * 原组件用 dCesiumMap 初始化底图，卸载时销毁地图。这里由调用方持有 Viewer。
 */
export default function start(viewer: Cesium.Viewer) {
  if (!viewer || viewer.isDestroyed()) throw new Error('需要有效的 Viewer')
  // const viewer = new Cesium.Viewer('custom1-1-1Container', {
  //   baseLayer: false,
  //   baseLayerPicker: false, // 是否显示底层选择器
  //   sceneMode: Cesium.SceneMode.SCENE2D,
  // });
  // console.log('viewer', viewer)
  const primitive = viewer.scene.primitives.add(
    new Cesium.Primitive({
      geometryInstances: new Cesium.GeometryInstance({
        geometry: new Cesium.PolygonGeometry({
          polygonHierarchy: new Cesium.PolygonHierarchy(
            Cesium.Cartesian3.fromDegreesArray([
              93.0, 40.0, 91.0, 35.0, 96.0, 30.0, 91.0, 30.0, 89.0, 40.0,
            ]),
          ),
        }),
        attributes: {
          color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.RED),
        },
      }),
      appearance: new Cesium.PerInstanceColorAppearance({
        flat: true, // 是否统一着色
      }),
    }),
  )
  let label: Cesium.Entity
  try {
    label = viewer.entities.add({
      position: Cesium.Cartesian3.fromDegrees(92.0, 38.0, 100),
      label: {
        text: '81%',
        font: '18px sans-serif',
        fillColor: Cesium.Color.BLACK,
        // 关键设置：禁用深度测试
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    })
  } catch (error) {
    viewer.scene.primitives.remove(primitive)
    throw error
  }

  // 以下是原示例的上下文释放实验，共享地图中请保持注释。
  // setTimeout(() => {
  //   // 尝试获取 WebGL 上下文
  //   let gl: any = (viewer.scene as any).context._originalGLContext;

  //   if (gl) {
  //     // 方法A：使用 lose_context 扩展
  //     const loseContext = gl.getExtension('WEBGL_lose_context');
  //     if (loseContext) {
  //       loseContext.loseContext();
  //       console.log(`已释放 Canvas ${1} 的 WebGL 上下文`);
  //     }

  //     // // 方法B：强制重置 canvas
  //     // gl.canvas.width = 1;
  //     // gl.canvas.height = 1;

  //     // // 方法C：删除事件监听器
  //     // const newCanvas = gl.canvas.cloneNode(false);
  //     // gl.canvas.parentNode.replaceChild(newCanvas, canvas);
  //   }
  // }, 3000);
  viewer.scene.requestRender()
  return function cancel() {
    if (viewer.isDestroyed()) return
    viewer.entities.remove(label)
    viewer.scene.primitives.remove(primitive)
    viewer.scene.requestRender()
  }
}

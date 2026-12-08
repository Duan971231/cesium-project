import * as Cesium from 'cesium'

import { demoScope } from '../common/demoScope'

/** 2-5-1 Primitive加载gltf · 原文件 component/Two/Model/Cesium2_5_1Model.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    const group = scope.primitives()
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(119, 26.75, 145000) })

    // entity添加
    scope.addEntity({
      position: Cesium.Cartesian3.fromDegrees(119, 27, 0),
      model: {
        uri: import.meta.env.BASE_URL + 'demos/images/glb/F15.glb',
        // scale: 10,
        minimumPixelSize: 100, // 最小尺寸
        // maximumScale: 10, // minimumPixelSize的上限
        incrementallyLoadTextures: true, // 确定在加载模型后纹理是否可以继续流入。
        runAnimations: true, // 指定是否应启动模型中指定的glTF动画。
        clampAnimations: true, // 指定glTF动画是否应在没有关键帧的持续时间内保持最后一个姿势
        shadows: Cesium.ShadowMode.CAST_ONLY,
        heightReference: Cesium.HeightReference.NONE,
        // silhouetteSize: 5, //边框大小
        // silhouetteColor: Cesium.Color.fromCssColorString('#001aff'), //边框
        colorBlendMode: Cesium.ColorBlendMode.REPLACE, // 颜色混合模式
        // colorBlendAmount: 0.5, // 用于指定 colorBlendMode 为 MIX 时的颜色强度。值0.0会产生模型的着色，而值1.0会导致纯色，介于两者之间的任何值都会导致两者混合。
        color: Cesium.Color.fromCssColorString('rgba(254, 129, 6, 0.65)'), //混合色
      },
    })
    // 控制模型运动
    // entity.model.runAnimations = 1
    // entity.model.runAnimations = 0
    // primitive添加

    const position = Cesium.Cartesian3.fromDegrees(119, 26.5, 1000)
    // 2. 创建 HeadingPitchRoll 对象
    const hpr = new Cesium.HeadingPitchRoll(0, 0, 0)
    // 3. 计算变换矩阵
    const matrix = Cesium.Transforms.headingPitchRollToFixedFrame(position, hpr)
    const model = await Cesium.Model.fromGltfAsync({
      modelMatrix: matrix,
      show: true,
      // id: e.id,
      url: import.meta.env.BASE_URL + 'demos/images/glb/F15.glb',
      // basePath: '/',
      scale: 1,
      // enableVerticalExaggeration: true, // 当 Scene.verticalExaggeration 设置为非 1.0 时，模型沿椭球法线被夸大。
      minimumPixelSize: 100000, // 模型最低视角的大小
      maximumScale: 3000, // 显示最小模型的高度，相机超过这个高度，就开始模型缩小
      allowPicking: true, // ，每个原基都可以用 Scene#pick 来选择。
      incrementallyLoadTextures: true, // 是否允许模型纹理渐进式加载
      asynchronous: true, // 异步加载
      shadows: Cesium.ShadowMode.DISABLED,
      // enableDebugWireframe: true, // 仅用于调试。必须将此设置为真，debugWireframe 才能在 WebGL1 中工作。模型加载后无法设置。
      // debugWireframe: true, // 用线框画模型。只有当 enableDebugWireframe 设置为 true，才会在 WebGL1 上工作。
      cull: true, // 是否应该用 frustum/horizon 剔除来剔除模型。如果模型是 3D Tiles 图块集的一部分，这个属性总是为假，因为使用的是 3D Tiles 剔除系统
      // upAxis: Cesium.Axis.Y, // 模型的上轴
      // forwardAxis: Cesium.Axis.Z, // 模型的前轴
      // heightReference: Cesium.HeightReference.NONE,
      // scene: '', // 对于使用heightReference属性的模型，必须通过该数据。
      // distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 1000000), // 可选，距离相机多远范围内可见

      // silhouetteSize: 5, //边框大小
      // silhouetteColor: Cesium.Color.fromCssColorString('#001aff'), //边框
      colorBlendMode: Cesium.ColorBlendMode.REPLACE, // 颜色混合模式
      // colorBlendAmount: 0.5, // 用于指定 colorBlendMode 为 MIX 时的颜色强度。值0.0会产生模型的着色，而值1.0会导致纯色，介于两者之间的任何值都会导致两者混合。
      color: Cesium.Color.fromCssColorString('#f00'), //混合色
      // showOutline: true,
      // outlineColor:
    })

    // model.activeAnimations.addAll();
    if (signal?.aborted || viewer.isDestroyed()) {
      model.destroy()
      scope.check()
    }
    group.add(model)
    viewer.scene.requestRender()
    viewer.scene.requestRender()
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

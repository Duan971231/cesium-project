import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

// 定义配置接口
interface FireEffectConfig {
  lng: number
  lat: number
  height?: number
}

// 定义视图模型接口
interface FireEffectViewModel {
  emissionRate: number
  gravity: number
  minimumParticleLife: number
  maximumParticleLife: number
  minimumSpeed: number
  maximumSpeed: number
  startScale: number
  endScale: number
  particleSize: number
  heading?: number
  pitch?: number
  roll?: number
  spin?: boolean
}

export class FireEffect {
  private viewer: Cesium.Viewer
  private viewModel: FireEffectViewModel
  private emitterModelMatrix: Cesium.Matrix4
  private translation: Cesium.Cartesian3
  private rotation: Cesium.Quaternion
  private hpr: Cesium.HeadingPitchRoll
  private trs: Cesium.TranslationRotationScale
  private scene: Cesium.Scene
  private particleSystem: Cesium.ParticleSystem | null
  private entity: Cesium.Entity

  // 用于事件监听器的引用，便于后续移除
  private preUpdateListener?: (scene: Cesium.Scene, time: Cesium.JulianDate) => void

  constructor(viewer: Cesium.Viewer, config: FireEffectConfig) {
    this.viewer = viewer

    // 初始化视图模型
    this.viewModel = {
      emissionRate: 5,
      gravity: 0.0,
      minimumParticleLife: 1,
      maximumParticleLife: 6,
      minimumSpeed: 1.0,
      maximumSpeed: 4.0,
      startScale: 0.0,
      endScale: 10.0,
      particleSize: 25.0,
      heading: 0.0,
      pitch: 0.0,
      roll: 0.0,
      spin: false,
    }

    // 初始化变换对象
    this.emitterModelMatrix = new Cesium.Matrix4()
    this.translation = new Cesium.Cartesian3()
    this.rotation = new Cesium.Quaternion()
    this.hpr = new Cesium.HeadingPitchRoll()
    this.trs = new Cesium.TranslationRotationScale()

    this.scene = this.viewer.scene
    this.particleSystem = null

    // 创建实体
    const position = Cesium.Cartesian3.fromDegrees(config.lng, config.lat, config.height || 0)

    this.entity = this.viewer.entities.add({
      position: position,
      name: 'Fire Effect Entity',
      description: '火焰特效位置',
    })

    this.init()
  }

  private init(): void {
    // 设置动画和深度测试
    this.viewer.clock.shouldAnimate = true
    this.viewer.scene.globe.depthTestAgainstTerrain = false

    // 创建粒子系统
    const particleSystem = this.scene.primitives.add(
      new Cesium.ParticleSystem({
        image: import.meta.env.BASE_URL + 'demos/images/fire.png', // 粒子纹理路径
        startColor: new Cesium.Color(1, 1, 1, 1),
        endColor: new Cesium.Color(0.5, 0, 0, 0),
        startScale: this.viewModel.startScale,
        endScale: this.viewModel.endScale,
        minimumParticleLife: this.viewModel.minimumParticleLife,
        maximumParticleLife: this.viewModel.maximumParticleLife,
        minimumSpeed: this.viewModel.minimumSpeed,
        maximumSpeed: this.viewModel.maximumSpeed,
        imageSize: new Cesium.Cartesian2(this.viewModel.particleSize, this.viewModel.particleSize),
        emissionRate: this.viewModel.emissionRate,
        lifetime: 16.0,
        loop: true,
        sizeInMeters: true,
        emitter: new Cesium.ConeEmitter(Cesium.Math.toRadians(45.0)),
      }),
    )

    this.particleSystem = particleSystem
    this.setupPreUpdateEvent()
  }

  private setupPreUpdateEvent(): void {
    // 创建预更新事件监听器
    this.preUpdateListener = (scene: Cesium.Scene, time: Cesium.JulianDate) => {
      if (!this.particleSystem || !this.entity) {
        return
      }

      // 更新粒子系统的模型矩阵
      this.particleSystem.modelMatrix = this.computeModelMatrix(this.entity, time)
      this.particleSystem.emitterModelMatrix = this.computeEmitterModelMatrix()

      // 如果启用旋转，更新角度
      if (this.viewModel.spin) {
        this.viewModel.heading = (this.viewModel.heading || 0) + 1.0
        this.viewModel.pitch = (this.viewModel.pitch || 0) + 1.0
        this.viewModel.roll = (this.viewModel.roll || 0) + 1.0
      }
    }

    // 添加事件监听器
    this.viewer.scene.preUpdate.addEventListener(this.preUpdateListener)
  }

  private computeModelMatrix(entity: Cesium.Entity, time: Cesium.JulianDate): Cesium.Matrix4 {
    return entity.computeModelMatrix(time, new Cesium.Matrix4())
  }

  private computeEmitterModelMatrix(): Cesium.Matrix4 {
    this.hpr = Cesium.HeadingPitchRoll.fromDegrees(
      this.viewModel.heading || 0.0,
      this.viewModel.pitch || 0.0,
      this.viewModel.roll || 0.0,
      this.hpr,
    )

    this.trs.translation = Cesium.Cartesian3.fromElements(-4.0, 0.0, 1.4, this.translation)

    this.trs.rotation = Cesium.Quaternion.fromHeadingPitchRoll(this.hpr, this.rotation)

    return Cesium.Matrix4.fromTranslationRotationScale(this.trs, this.emitterModelMatrix)
  }

  /**
   * 更新视图模型参数
   * @param updates 要更新的参数
   */
  public updateViewModel(updates: Partial<FireEffectViewModel>): void {
    Object.assign(this.viewModel, updates)

    // 如果粒子系统存在，更新相关属性
    if (this.particleSystem) {
      if (updates.emissionRate !== undefined) {
        this.particleSystem.emissionRate = updates.emissionRate
      }
      if (updates.startScale !== undefined) {
        this.particleSystem.startScale = updates.startScale
      }
      if (updates.endScale !== undefined) {
        this.particleSystem.endScale = updates.endScale
      }
      // 可以根据需要添加更多可更新的属性
    }
  }

  /**
   * 获取当前视图模型
   */
  public getViewModel(): FireEffectViewModel {
    return { ...this.viewModel } // 返回副本以避免直接修改
  }

  /**
   * 获取粒子系统实例
   */
  public getParticleSystem(): Cesium.ParticleSystem | null {
    return this.particleSystem
  }

  /**
   * 获取实体实例
   */
  public getEntity(): Cesium.Entity {
    return this.entity
  }

  /**
   * 移除事件监听器
   */
  private removeEventListeners(): void {
    if (this.preUpdateListener) {
      this.viewer.scene.preUpdate.removeEventListener(this.preUpdateListener)
      delete this.preUpdateListener
    }
  }

  /**
   * 清理资源
   */
  private cleanup(): void {
    this.emitterModelMatrix = new Cesium.Matrix4()
    this.translation = new Cesium.Cartesian3()
    this.rotation = new Cesium.Quaternion()
    this.hpr = new Cesium.HeadingPitchRoll()
    this.trs = new Cesium.TranslationRotationScale()
  }

  /**
   * 移除粒子特效
   */
  public remove(): void {
    // 移除事件监听器
    this.removeEventListeners()

    // 移除粒子系统
    if (this.particleSystem) {
      this.scene.primitives.remove(this.particleSystem)
      this.particleSystem = null
    }

    // 移除实体
    if (this.entity) {
      this.viewer.entities.remove(this.entity)
    }

    // 清理资源
    this.cleanup()
  }

  /**
   * 设置火焰位置
   * @param lng 经度
   * @param lat 纬度
   * @param height 高度（可选）
   */
  public setPosition(lng: number, lat: number, height?: number): void {
    const position = Cesium.Cartographic.fromDegrees(lng, lat, height || 0)
    ;(this.entity.position as Cesium.ConstantPositionProperty).setValue(
      Cesium.Cartesian3.fromRadians(position.longitude, position.latitude, position.height),
    )
  }

  /**
   * 显示/隐藏火焰特效
   * @param visible 是否可见
   */
  public setVisible(visible: boolean): void {
    if (this.particleSystem) {
      this.particleSystem.show = visible
    }
    this.entity.show = visible
  }

  /**
   * 销毁实例（完全清理）
   */
  public destroy(): void {
    this.remove()
    // 清除所有引用
  }
}

// 可选：创建默认配置的函数
export function createDefaultFireEffectConfig(): FireEffectConfig {
  return {
    lng: 116.397,
    lat: 39.907,
    height: 0,
  }
}

// 使用示例
/*
// 创建火焰特效
const fireEffect = new FireEffect(viewer, {
    lng: 116.397,
    lat: 39.907,
    height: 100
});

// 更新参数
fireEffect.updateViewModel({
    emissionRate: 10,
    particleSize: 30,
    spin: true
});

// 改变位置
fireEffect.setPosition(116.4, 39.9, 150);

// 隐藏特效
fireEffect.setVisible(false);

// 移除特效
fireEffect.remove();
// 或完全销毁
fireEffect.destroy();
*/

/** 5-3-1 火焰 · component/Five/Cesium5_3_1FireEffect.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    const fire = new FireEffect(viewer, {
      lng: -117.16,
      lat: 32.71,
    })
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(-117.16, 32.71, 1500.0),
    })
    scope.own(() => fire.destroy())
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

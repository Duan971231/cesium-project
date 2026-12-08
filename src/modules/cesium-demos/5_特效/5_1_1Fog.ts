import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

/**
 * 天气特效类型
 */
type WeatherEffectType = 'snow' | 'rain' | 'fog'

/**
 * 天气特效参数
 */
interface WeatherEffectOptions {
  /** 天气特效名称 */
  name: string
  /** 天气特效类型 */
  type: WeatherEffectType
  /** 特效颜色（可选） */
  color?: Cesium.Color
  /** 雾效果颜色（可选） */
  fogColor?: Cesium.Color
  /** 雾效果透明度（可选） */
  fogOpacity?: number
  /** 雪密度（可选） */
  snowDensity?: number
  /** 雨密度（可选） */
  rainDensity?: number
}
/**
 * @class DEUGlobe.Scene.sceneEffects.weatherEffects
 * @category 场景
 * @classdesc 场景特效-天气特效
 */
export class WeatherEffects {
  private viewer: Cesium.Viewer
  private name: string
  private type: WeatherEffectType
  private stage: Cesium.PostProcessStage | null = null

  /**
   * 创建天气特效
   * @param viewer - Cesium.Viewer 实例
   * @param options - 特效参数
   */
  constructor(viewer: Cesium.Viewer, options: WeatherEffectOptions) {
    if (!viewer) {
      throw new Error('Viewer is required')
    }

    if (!options || !options.name || !options.type) {
      throw new Error('Name and type are required in options')
    }

    this.viewer = viewer
    this.name = options.name
    this.type = options.type

    // 检查是否已存在同名特效
    const existingStage = this.getStage()
    if (existingStage) {
      console.warn(`Weather effect with name "${this.name}" already exists`)
      this.stage = existingStage
      return
    }

    // 根据类型创建对应的特效
    const fragmentShader = this.getFragmentShader(this.type)
    const uniforms = this.createUniforms(options)

    // 创建后处理阶段
    this.stage = new Cesium.PostProcessStage({
      name: this.name,
      fragmentShader: fragmentShader,
      uniforms: uniforms,
    })

    // 添加到场景
    this.viewer.scene.postProcessStages.add(this.stage)
  }

  /**
   * 获取指定类型的片段着色器
   * @param type - 天气特效类型
   * @param options - 特效参数
   * @returns 片段着色器代码
   */
  private getFragmentShader(type: WeatherEffectType): string {
    switch (type) {
      case 'snow':
        return this.getSnowShader()
      case 'rain':
        return this.getRainShader()
      case 'fog':
        return this.getFogShader()
      default:
        throw new Error(`Unsupported weather effect type: ${type}`)
    }
  }

  /**
   * 创建统一变量
   * @param options - 特效参数
   * @returns 统一变量配置
   */
  private createUniforms(options: WeatherEffectOptions): Record<string, unknown> {
    const uniforms: Record<string, unknown> = {}

    switch (options.type) {
      case 'snow':
      case 'rain':
        uniforms['color'] = options.color || Cesium.Color.fromAlpha(Cesium.Color.BLACK, 1.0)
        uniforms['rainIntensity'] = 1.0
        uniforms['rainSpeed'] = 1.0
        uniforms['windStrength'] = 1.0
        uniforms['snowIntensity'] = 1
        break
      case 'fog':
        uniforms['fogColor'] =
          options.fogColor || new Cesium.Color(0.8, 0.8, 0.8, options.fogOpacity || 0.5)
        uniforms['fogDensity'] = options.fogOpacity || 0.8
        break
    }

    return uniforms
  }

  /**
   * 获取雪特效着色器
   * @param density - 雪密度
   * @returns 着色器代码
   */
  private getSnowShader(): string {
    return `
    

precision highp float;
precision highp int;
precision highp sampler2D;

uniform sampler2D colorTexture;
uniform vec4 color;
uniform float snowIntensity;

in vec2 v_textureCoordinates;


float snow(vec2 uv, float scale, float intensity) {
    float time = czm_frameNumber / 60.0;
    float w = smoothstep(1.0, 0.0, -uv.y * (scale / 10.0));
    if (w < 0.1) return 0.0;
    
    uv += time / scale;
    uv.y += time * 2.0 / scale;
    uv.x += sin(uv.y + time * 0.5) / scale;
    uv *= scale;
    
    vec2 s = floor(uv);
    vec2 f = fract(uv);
    vec2 p = vec2(0.0); // 初始化p
    float k = 3.0;
    float d;
    
    p = 0.5 + 0.35 * sin(11.0 * fract(sin((s + p + scale) * mat2(7.0, 3.0, 6.0, 5.0)) * 5.0)) - f;
    d = length(p);
    k = min(d, k);
    k = smoothstep(0.0, k, sin(f.x + f.y) * 0.01);
    
    return k * w * intensity;
}

void main(void) {
    vec2 resolution = czm_viewport.zw;
    vec2 uv = (gl_FragCoord.xy * 2.0 - resolution.xy) / min(resolution.x, resolution.y);
    
    vec3 finalColor = vec3(0.0);
    float c = 0.0;
    
    c += snow(uv, 10.0, snowIntensity);
    c += snow(uv, 8.0, snowIntensity);
    c += snow(uv, 6.0, snowIntensity);
    c += snow(uv, 5.0, snowIntensity);
    
    finalColor = vec3(c);
    vec4 originalColor = texture(colorTexture, v_textureCoordinates);
    
    float blendFactor = c * 0.5;
    vec3 snowColor = color.rgb;
    if (length(snowColor) < 0.1) {
        snowColor = vec3(1.0);
    }
    
    vec3 mixedColor = mix(originalColor.rgb, snowColor, blendFactor);
    out_FragColor = vec4(mixedColor, originalColor.a);
}
    `
  }

  /**
   * 获取雨特效着色器
   * @param density - 雨密度
   * @returns 着色器代码
   */
  private getRainShader(): string {
    return `

precision highp float;
precision highp int;
precision highp sampler2D;

// 所有uniform声明
uniform sampler2D colorTexture;
uniform vec4 color;
uniform float rainIntensity;
uniform float rainSpeed;
uniform float windStrength;

in vec2 v_textureCoordinates;


float hash(float x) {
    return fract(sin(x * 133.3) * 13.13);
}

void main(void) {
    float time = czm_frameNumber / 60.0 * rainSpeed;
    vec2 resolution = czm_viewport.zw;
    vec2 uv = (gl_FragCoord.xy * 2.0 - resolution.xy) / min(resolution.x, resolution.y);
    
    vec3 rainColor = color.rgb;
    if (length(rainColor) < 0.01) {
        rainColor = vec3(0.6, 0.7, 0.8);
    }
    
    float angle = -0.4 * windStrength;
    float si = sin(angle);
    float co = cos(angle);
    
    uv = mat2(co, -si, si, co) * uv;
    uv *= length(uv + vec2(0.0, 4.9)) * 0.3 + 1.0;
    
    float v = 1.0 - sin(hash(floor(uv.x * 100.0)) * 2.0);
    float b = clamp(abs(sin(20.0 * time * v + uv.y * (5.0 / (2.0 + v)))) - 0.95, 0.0, 1.0) * 20.0 * rainIntensity;
    
    vec3 rainEffect = rainColor * v * b;
    vec4 originalColor = texture(colorTexture, v_textureCoordinates);
    
    float blendFactor = length(rainEffect) * 0.5 * color.a;
    blendFactor = clamp(blendFactor, 0.0, 1.0);
    
    vec3 finalColor = mix(originalColor.rgb, rainEffect, blendFactor);
    out_FragColor = vec4(finalColor, originalColor.a);
}
    `
  }

  /**
   * 获取雾特效着色器
   * @param options - 特效参数
   * @returns 着色器代码
   */
  private getFogShader(): string {
    return `
    
    
    // 统一变量
    uniform sampler2D colorTexture;
    uniform sampler2D depthTexture;
    uniform vec4 fogColor;
    uniform float fogDensity;
    
    // 输入变量（从顶点着色器传递）
    in vec2 v_textureCoordinates;
    
    // 输出变量
    
    
    void main(void) {
        // 读取纹理
        vec4 originalColor = texture(colorTexture, v_textureCoordinates);
        float depth = texture(depthTexture, v_textureCoordinates).r;
        
        // 基于深度的雾强度计算
        // 注意：实际深度可能需要线性化，根据Cesium的深度缓冲格式
        float fogFactor = exp(-pow(depth * fogDensity, 2.0));
        fogFactor = clamp(fogFactor, 0.0, 1.0);
        
        // 根据深度调整雾的颜色混合
        float distanceFactor = smoothstep(0.2, 0.8, depth);
        vec4 finalFogColor = vec4(fogColor.rgb, fogColor.a * distanceFactor);
        
        // 混合原始颜色和雾效果
        out_FragColor = mix(originalColor, finalFogColor, fogColor.a * (1.0 - fogFactor));
        out_FragColor.a = originalColor.a; // 保持原始透明度
    }
    `
  }

  /**
   * 获取当前特效阶段
   * @returns 后处理阶段实例或null
   */
  private getStage(): Cesium.PostProcessStage | null {
    if (this.stage) {
      return this.stage
    }

    const stages = this.viewer.scene.postProcessStages
    for (let i = 0; i < stages.length; i++) {
      const stage = stages.get(i)
      if (stage instanceof Cesium.PostProcessStage && stage.name === this.name) {
        this.stage = stage
        return stage
      }
    }

    return null
  }

  /**
   * 移除天气特效
   * @returns 是否成功移除
   */
  public remove(): boolean {
    const stage = this.getStage()
    if (stage) {
      this.viewer.scene.postProcessStages.remove(stage)
      this.stage = null
      return true
    }
    return false
  }

  /**
   * 更新特效参数
   * @param options - 新的特效参数
   */
  public update(options: Partial<WeatherEffectOptions>): void {
    const stage = this.getStage()
    if (!stage) {
      console.warn(`Weather effect "${this.name}" not found`)
      return
    }

    // 更新统一变量
    if (options.color && stage.uniforms && 'color' in stage.uniforms) {
      stage.uniforms['color'] = options.color
    }

    if (options.fogColor && stage.uniforms && 'fogColor' in stage.uniforms) {
      stage.uniforms['fogColor'] = options.fogColor
    }

    if (options.fogOpacity !== undefined && stage.uniforms && 'fogDensity' in stage.uniforms) {
      stage.uniforms['fogDensity'] = options.fogOpacity
    }

    // 如果需要更改类型，需要重新创建特效
    if (options.type && options.type !== this.type) {
      this.remove()
      const newOptions: WeatherEffectOptions = { ...options, name: this.name, type: options.type }

      const fragmentShader = this.getFragmentShader(options.type)
      const uniforms = this.createUniforms(newOptions)

      this.stage = new Cesium.PostProcessStage({
        name: this.name,
        fragmentShader: fragmentShader,
        uniforms: uniforms,
      })

      this.viewer.scene.postProcessStages.add(this.stage)
      this.type = options.type
    }
  }

  /**
   * 启用或禁用特效
   * @param enabled - 是否启用
   */
  public setEnabled(enabled: boolean): void {
    const stage = this.getStage()
    if (stage) {
      stage.enabled = enabled
    }
  }

  /**
   * 获取特效是否启用
   * @returns 是否启用
   */
  public isEnabled(): boolean {
    const stage = this.getStage()
    return stage ? stage.enabled : false
  }

  /**
   * 获取特效名称
   * @returns 特效名称
   */
  public getName(): string {
    return this.name
  }

  /**
   * 获取特效类型
   * @returns 特效类型
   */
  public getType(): WeatherEffectType {
    return this.type
  }

  /**
   * 销毁特效，释放资源
   */
  public destroy(): void {
    this.remove()
  }
}

// 导出类型
export type { WeatherEffectOptions, WeatherEffectType }

/** 5-1-1 雨雪雾 · component/Five/Cesium5_1_1Fog.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()

    const weather = new WeatherEffects(viewer, {
      name: Cesium.createGuid(),
      type: 'snow',
    })
    scope.own(() => weather.destroy())
    return {
      cancel: scope.cancel,
      controls: [
        {
          type: 'select' as const,
          label: '天气',
          value: () => weather.getType(),
          options: [
            { value: 'snow', label: '雪' },
            { value: 'rain', label: '雨' },
            { value: 'fog', label: '雾' },
          ],
          change: (type: string) => {
            scope.check()
            if (type === 'snow' || type === 'rain' || type === 'fog') weather.update({ type })
          },
        },
      ],
    }
  } catch (error) {
    scope.cancel()
    throw error
  }
}

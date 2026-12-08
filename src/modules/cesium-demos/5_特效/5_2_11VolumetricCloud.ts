import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

export interface VolumetricCloudOptions {
  /** 云层底部高度（米），默认 1500 */
  cloudBase?: number
  /** 云层顶部高度（米），默认 4500 */
  cloudTop?: number
  /** 云覆盖率 0-1，默认 0.5 */
  coverage?: number
  /** 风速（米/秒），默认 20 */
  windSpeed?: number
  /** 云密度系数，默认 0.003 */
  density?: number
}

/**
 * 体积云渲染类
 * 基于 PostProcessStage + Ray Marching 实现真实体积云效果
 * 特性：3D FBM噪声、Beer-Lambert光照吸收、Henyey-Greenstein散射、风动画
 */
export class VolumetricCloud {
  private viewer: Cesium.Viewer | null = null
  private stage: Cesium.PostProcessStage | null = null
  private startTime: number

  constructor(viewer: Cesium.Viewer, options: VolumetricCloudOptions = {}) {
    this.viewer = viewer
    this.startTime = Date.now()

    const cloudBase = options.cloudBase ?? 1500.0
    const cloudTop = options.cloudTop ?? 4500.0
    const coverage = options.coverage ?? 0.5
    const windSpeed = options.windSpeed ?? 20.0
    const density = options.density ?? 0.003

    this.stage = new Cesium.PostProcessStage({
      name: 'volumetricCloud',
      fragmentShader: VolumetricCloud.getFragmentShader(),
      uniforms: {
        u_time: () => (Date.now() - this.startTime) / 1000.0,
        u_cloudBase: cloudBase,
        u_cloudTop: cloudTop,
        u_coverage: coverage,
        u_windSpeed: windSpeed,
        u_density: density,
      },
    })

    viewer.scene.postProcessStages.add(this.stage)
  }

  private static getFragmentShader(): string {
    return /* glsl */ `
      uniform sampler2D colorTexture;
      uniform sampler2D depthTexture;
      uniform float u_time;
      uniform float u_cloudBase;
      uniform float u_cloudTop;
      uniform float u_coverage;
      uniform float u_windSpeed;
      uniform float u_density;

      in vec2 v_textureCoordinates;

      const float EARTH_RADIUS = 6371000.0;
      const float PI = 3.14159265359;
      const int MARCH_STEPS = 48;
      const int LIGHT_STEPS = 4;

      // ==================== 噪声函数 ====================

      // 标量 hash（用于 ray march 抖动）
      float hash13(vec3 p) {
        p = fract(p * vec3(443.897, 397.297, 491.187));
        p += dot(p, p.yxz + 19.19);
        return fract((p.x + p.y) * p.z);
      }

      // 3D 梯度 hash → [-1, 1]^3（无 sin，跨 GPU 稳定）
      vec3 hash33(vec3 p) {
        p = fract(p * vec3(0.1031, 0.1030, 0.0973));
        p += dot(p, p.yxz + 33.33);
        return -1.0 + 2.0 * fract((p.xxy + p.yxx) * p.zyx);
      }

      // 3D Gradient Noise（Perlin 风格）
      // 格点存梯度向量，五次 Hermite 插值，无网格方向偏好
      float gnoise(vec3 p) {
        vec3 i = floor(p);
        vec3 f = fract(p);
        // 五次插值：C2 连续，消除二阶导数跳变
        vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);

        return mix(
          mix(mix(dot(hash33(i + vec3(0, 0, 0)), f - vec3(0, 0, 0)),
                  dot(hash33(i + vec3(1, 0, 0)), f - vec3(1, 0, 0)), u.x),
              mix(dot(hash33(i + vec3(0, 1, 0)), f - vec3(0, 1, 0)),
                  dot(hash33(i + vec3(1, 1, 0)), f - vec3(1, 1, 0)), u.x), u.y),
          mix(mix(dot(hash33(i + vec3(0, 0, 1)), f - vec3(0, 0, 1)),
                  dot(hash33(i + vec3(1, 0, 1)), f - vec3(1, 0, 1)), u.x),
              mix(dot(hash33(i + vec3(0, 1, 1)), f - vec3(0, 1, 1)),
                  dot(hash33(i + vec3(1, 1, 1)), f - vec3(1, 1, 1)), u.x), u.y),
          u.z
        );
      }

      // octave 间旋转矩阵，打破各层网格对齐
      const mat3 fbmRot = mat3(
         0.00,  0.80,  0.60,
        -0.80,  0.36, -0.48,
        -0.60, -0.48,  0.64
      );

      // FBM 4 octaves — 基础形状
      float fbm4(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * gnoise(p);
          p = fbmRot * p * 2.0;
          a *= 0.5;
        }
        return v * 0.5 + 0.5; // 映射到 [0, 1] 近似范围
      }

      // FBM 3 octaves — 细节侵蚀 & 天气图
      float fbm3(vec3 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 3; i++) {
          v += a * gnoise(p);
          p = fbmRot * p * 2.0;
          a *= 0.5;
        }
        return v * 0.5 + 0.5;
      }

      // ==================== 云密度采样 ====================

      // 通用的高度和风偏移计算（避免重复代码）
      float getH(vec3 worldPos) {
        float alt = length(worldPos) - EARTH_RADIUS;
        return (alt - u_cloudBase) / (u_cloudTop - u_cloudBase);
      }

      vec3 getSP(vec3 worldPos) {
        vec3 wind = vec3(u_time * u_windSpeed, 0.0, u_time * u_windSpeed * 0.3);
        return worldPos * 0.0003 + wind * 0.0003;
      }

      // 廉价密度采样（光照步进专用）
      // 跳过天气图和细节侵蚀，只算形状 + 高度梯度
      // gnoise 调用：fbm3(hNoise)=3 + fbm4(shape)=4 = 7 次（vs 完整版 13 次）
      float sampleDensityLow(vec3 worldPos) {
        float h = getH(worldPos);
        if (h < 0.0 || h > 1.0) return 0.0;

        vec3 sp = getSP(worldPos);

        float hNoise = fbm3(sp * 0.3) * 0.35;
        float h2 = clamp(h + hNoise - 0.17, 0.0, 1.0);
        float heightGrad = smoothstep(0.0, 0.3, h2) * smoothstep(1.0, 0.35, h2);

        float shape = fbm4(sp);
        float d = shape * heightGrad;
        return max(d - 0.25, 0.0) * 1.6;
      }

      // 完整密度采样（主 ray march 用）
      float sampleDensity(vec3 worldPos, bool doDetail) {
        float h = getH(worldPos);
        if (h < 0.0 || h > 1.0) return 0.0;

        vec3 sp = getSP(worldPos);

        float hNoise = fbm3(sp * 0.3) * 0.35;
        float h2 = clamp(h + hNoise - 0.17, 0.0, 1.0);
        float heightGrad = smoothstep(0.0, 0.3, h2) * smoothstep(1.0, 0.35, h2);

        // 天气图
        float weather = fbm3(sp * 0.12);
        weather = smoothstep(0.45 - u_coverage * 0.4, 0.75 - u_coverage * 0.25, weather);

        float shape = fbm4(sp);

        float d = shape;
        // 近处才加细节侵蚀
        if (doDetail) {
          d -= fbm3(sp * 4.0) * 0.35;
        }

        d = d * weather * heightGrad;
        return max(d - 0.25, 0.0) * 1.6;
      }

      // ==================== 光照 ====================

      // Henyey-Greenstein 相位函数
      float hgPhase(float cosTheta, float g) {
        float g2 = g * g;
        return (1.0 - g2) / (4.0 * PI * pow(1.0 + g2 - 2.0 * g * cosTheta, 1.5));
      }

      // ==================== 射线-球体相交 ====================

      vec2 raySphere(vec3 ro, vec3 rd, float r) {
        float b = dot(ro, rd);
        float c = dot(ro, ro) - r * r;
        float disc = b * b - c;
        if (disc < 0.0) return vec2(-1.0);
        float s = sqrt(disc);
        return vec2(-b - s, -b + s);
      }

      // ==================== 主函数 ====================

      void main() {
        vec4 scene = texture(colorTexture, v_textureCoordinates);

        // ---- 重建相机位置和射线方向 ----
        vec3 camPos = czm_inverseView[3].xyz;

        vec2 ndc = v_textureCoordinates * 2.0 - 1.0;
        vec4 eyeP = czm_inverseProjection * vec4(ndc, 1.0, 1.0);
        eyeP /= eyeP.w;
        vec3 rd = normalize((czm_inverseView * vec4(normalize(eyeP.xyz), 0.0)).xyz);

        // ---- 场景深度（用于遮挡） ----
        float rawD = czm_unpackDepth(texture(depthTexture, v_textureCoordinates));
        float maxT = 1.0e8;
        if (rawD > 0.0) {
          vec4 ec = czm_windowToEyeCoordinates(gl_FragCoord.xy, rawD);
          maxT = -ec.z / ec.w;
        }

        // ---- 云层球壳相交 ----
        float rIn = EARTH_RADIUS + u_cloudBase;
        float rOut = EARTH_RADIUS + u_cloudTop;
        vec2 hitIn = raySphere(camPos, rd, rIn);
        vec2 hitOut = raySphere(camPos, rd, rOut);

        float camAlt = length(camPos) - EARTH_RADIUS;
        float tS, tE;

        if (camAlt < u_cloudBase) {
          // 相机在云层下方（在外球壳内部，hitOut.x 为负是正常的，用 .y 判断）
          if (hitOut.y < 0.0) { out_FragColor = scene; return; }
          tS = max(hitIn.y, 0.0);
          tE = hitOut.y;
        } else if (camAlt > u_cloudTop) {
          // 相机在云层上方（在外球壳外部，hitOut.x 为入射点）
          if (hitOut.y < 0.0) { out_FragColor = scene; return; }
          tS = hitOut.x;
          tE = hitIn.x > 0.0 ? hitIn.x : hitOut.y;
        } else {
          // 相机在云层内部
          tS = 0.0;
          tE = hitOut.y;
        }

        if (tS < 0.0 || tE < 0.0 || tS >= tE) {
          out_FragColor = scene;
          return;
        }

        // 用场景深度裁剪（地形/建筑遮挡云）
        tE = min(tE, maxT);
        if (tS >= tE) {
          out_FragColor = scene;
          return;
        }

        // 限制最大步进距离（性能）
        float dist = min(tE - tS, 15000.0);
        tE = tS + dist;

        float dt = dist / float(MARCH_STEPS);
        float frameSeed = floor(u_time * 60.0);

        // ---- Ray Marching ----
        float T = 1.0;          // 透射率
        vec3 L = vec3(0.0);     // 累积光照

        vec3 sunDir = czm_sunDirectionWC;
        float mu = dot(rd, sunDir);
        // 双瓣相位函数：前向散射 + 弱后向散射
        float phase = 0.6 * hgPhase(mu, 0.4) + 0.4 * hgPhase(mu, -0.15);

        vec3 sunCol = vec3(1.0, 0.97, 0.92) * 2.5;
        vec3 ambCol = vec3(0.75, 0.82, 0.95) * 0.9;

        // 距离 LOD 阈值：超过此距离跳过细节噪声
        float lodDist = 8000.0;

        for (int i = 0; i < MARCH_STEPS; i++) {
          // 逐步独立抖动
          float jit = hash13(vec3(gl_FragCoord.xy, float(i) + frameSeed));
          float t = tS + (float(i) + jit) * dt;
          if (t > tE) break;

          vec3 pos = camPos + rd * t;
          // 距离 LOD：远处跳过细节噪声，省约 30% gnoise
          float d = sampleDensity(pos, t < lodDist);
          if (d < 0.001) continue;

          // ---- 光照步进（用廉价版密度采样） ----
          float lOD = 0.0;
          float lDist = 0.0;
          for (int j = 0; j < LIGHT_STEPS; j++) {
            float ldt = 80.0 * exp(float(j) * 0.8);
            lDist += ldt;
            vec3 lp = pos + sunDir * lDist;
            lOD += sampleDensityLow(lp) * ldt;
          }

          // 多重散射近似（展开为直接公式，避免循环）
          float odD = lOD * u_density;
          float msLum = exp(-odD) + 0.25 * exp(-odD * 0.5) + 0.0625 * exp(-odD * 0.25);

          // Powder 效果
          float powder = 1.0 - exp(-d * u_density * dt * 2.0);

          vec3 scatter = sunCol * msLum * phase * mix(1.0, powder, 0.4) + ambCol;

          // Beer-Lambert 吸收
          float sigE = d * u_density;
          float sT = exp(-sigE * dt);

          // 能量守恒积分
          L += T * scatter * (1.0 - sT);
          T *= sT;

          // 提前终止（已接近完全不透明）
          if (T < 0.01) break;
        }

        out_FragColor = vec4(scene.rgb * T + L, 1.0);
      }
    `
  }

  /** 动态设置云覆盖率 */
  setCoverage(coverage: number) {
    if (this.stage && this.stage.uniforms) {
      ;(this.stage.uniforms as Record<string, number>)['u_coverage'] = coverage
    }
  }

  /** 动态设置风速 */
  setWindSpeed(speed: number) {
    if (this.stage && this.stage.uniforms) {
      ;(this.stage.uniforms as Record<string, number>)['u_windSpeed'] = speed
    }
  }

  /** 动态设置云密度 */
  setDensity(density: number) {
    if (this.stage && this.stage.uniforms) {
      ;(this.stage.uniforms as Record<string, number>)['u_density'] = density
    }
  }

  /** 销毁体积云效果，释放资源 */
  destroy() {
    if (this.stage && this.viewer) {
      this.viewer.scene.postProcessStages.remove(this.stage)
      if (!this.stage.isDestroyed()) this.stage.destroy()
      this.stage = null
    }
    this.viewer = null
  }
}

/** 5-2-11 体积云 · component/Five/Cesium5_2_11VolumetricCloud.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, false)
    scope.check()
    const scene = viewer.scene,
      lighting = scene.globe.enableLighting,
      controller = scene.screenSpaceCameraController,
      height = controller.minimumCollisionTerrainHeight
    scope.own(() => {
      scene.globe.enableLighting = lighting
      controller.minimumCollisionTerrainHeight = height
    })

    // 开启光照，使太阳方向与云阴影一致
    viewer.scene.globe.enableLighting = true

    // 降低碰撞检测触发高度（默认 ~15892m，低于此高度会限制 pitch）
    // 设为 10m，仅在极贴地时才限制，500m 高度可自由抬头看云
    viewer.scene.screenSpaceCameraController.minimumCollisionTerrainHeight = 10

    // 创建体积云
    const cloud = new VolumetricCloud(viewer, {
      cloudBase: 2000,
      cloudTop: 5000,
      coverage: 0.5,
      windSpeed: 20,
      density: 0.005,
    })

    // 设置相机位置：地面500m高度仰视观察体积云
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(120.0, 30.0, 5000),
      orientation: {
        heading: Cesium.Math.toRadians(30),
        pitch: Cesium.Math.toRadians(15),
        roll: 0,
      },
    })
    scope.own(() => cloud.destroy())
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

export interface WaterShaderOptions {
  /** 矩形范围 [west, south, east, north] 经纬度 */
  rectangle: [number, number, number, number]
  /** 水面高度（米），默认 0 */
  height?: number
  /** 流动速度，默认 1.0 */
  speed?: number
  /** 波浪密度，默认 0.002（每米对应的 UV 单位） */
  waveScale?: number
}

/**
 * 水面着色器 — PostProcessStage + 深度缓冲方案
 *
 * 原理：对每个屏幕像素重建相机射线，与水面平面求交。
 * 若水面比场景地形更近 → 渲染 water.glsl 移植的水面效果；
 * 否则直通场景颜色（地形露出水面）。
 *
 * 水面效果忠实移植自 Shadertoy "Where the River Goes" by @P_Malin：
 * - FBM 双相流动法线（SampleFlowingNormal）
 * - 泡沫（SampleWaterFoam）
 * - 菲涅尔反射 / 折射
 * - 水下消光（Beer-Lambert）
 * - 岸边渐变
 */
export class WaterShader {
  private viewer: Cesium.Viewer | null = null
  private stage: Cesium.PostProcessStage | null = null
  private startTime: number
  private prevRequestRenderMode: boolean

  constructor(viewer: Cesium.Viewer, options: WaterShaderOptions) {
    this.viewer = viewer
    this.startTime = Date.now()

    // 关闭按需渲染，保证动画连续播放
    this.prevRequestRenderMode = viewer.scene.requestRenderMode
    viewer.scene.requestRenderMode = false

    const { rectangle, height = 0, speed = 1.0, waveScale = 0.002 } = options

    // ---- 预计算水面平面（局部切线坐标系） ----
    const centerLon = (rectangle[0] + rectangle[2]) / 2
    const centerLat = (rectangle[1] + rectangle[3]) / 2
    const center = Cesium.Cartesian3.fromDegrees(centerLon, centerLat, height)

    // 椭球体法线 = 水面"上方向"
    const normal = Cesium.Ellipsoid.WGS84.geodeticSurfaceNormal(center, new Cesium.Cartesian3())

    // 东向量
    const east = new Cesium.Cartesian3()
    Cesium.Cartesian3.cross(Cesium.Cartesian3.UNIT_Z, normal, east)
    if (Cesium.Cartesian3.magnitude(east) < 0.01) {
      Cesium.Cartesian3.cross(Cesium.Cartesian3.UNIT_X, normal, east)
    }
    Cesium.Cartesian3.normalize(east, east)

    // 北向量
    const north = new Cesium.Cartesian3()
    Cesium.Cartesian3.cross(normal, east, north)
    Cesium.Cartesian3.normalize(north, north)

    // 水面范围（米）
    const corner = Cesium.Cartesian3.fromDegrees(rectangle[2], rectangle[3], height)
    const diff = Cesium.Cartesian3.subtract(corner, center, new Cesium.Cartesian3())
    const halfW = Math.abs(Cesium.Cartesian3.dot(diff, east))
    const halfH = Math.abs(Cesium.Cartesian3.dot(diff, north))

    this.stage = new Cesium.PostProcessStage({
      name: 'waterShader',
      fragmentShader: WaterShader.getFragmentShader(),
      uniforms: {
        u_time: () => (Date.now() - this.startTime) / 1000.0,
        u_waterCenter: center,
        u_waterNormal: normal,
        u_waterEast: east,
        u_waterNorth: north,
        u_waterExtent: new Cesium.Cartesian2(halfW, halfH),
        u_speed: speed,
        u_waveScale: waveScale,
      },
    })

    viewer.scene.postProcessStages.add(this.stage)
  }

  // ================================================================
  //  GLSL 片段着色器
  // ================================================================
  private static getFragmentShader(): string {
    return /* glsl */ `
      uniform sampler2D colorTexture;
      uniform sampler2D depthTexture;
      uniform float u_time;
      uniform vec3 u_waterCenter;
      uniform vec3 u_waterNormal;
      uniform vec3 u_waterEast;
      uniform vec3 u_waterNorth;
      uniform vec2 u_waterExtent;
      uniform float u_speed;
      uniform float u_waveScale;

      in vec2 v_textureCoordinates;

      // ===================== 噪声（移植自 water.glsl）=====================
      const vec2 MOD2 = vec2(4.438975, 3.972973);
      const int k_fmbWaterSteps = 4;

      float Hash(float p) {
        vec2 p2 = fract(vec2(p) * MOD2);
        p2 += dot(p2.yx, p2.xy + 19.19);
        return fract(p2.x * p2.y);
      }

      vec2 Hash2(float p) {
        vec3 p3 = fract(vec3(p) * vec3(0.1031, 0.1030, 0.0973));
        p3 += dot(p3, p3.yzx + 19.19);
        return fract((p3.xx + p3.yz) * p3.zy);
      }

      float SmoothNoise(vec2 o) {
        vec2 p = floor(o);
        vec2 f = fract(o);
        float n = p.x + p.y * 57.0;
        float a = Hash(n);
        float b = Hash(n + 1.0);
        float c = Hash(n + 57.0);
        float d = Hash(n + 58.0);
        vec2 t = f * f * (3.0 - 2.0 * f);
        return a + (b - a) * t.x + (c - a) * t.y + (a - b + d - c) * t.x * t.y;
      }

      vec3 SmoothNoise_DXY(vec2 o) {
        vec2 p = floor(o);
        vec2 f = fract(o);
        float n = p.x + p.y * 57.0;
        float a = Hash(n);
        float b = Hash(n + 1.0);
        float c = Hash(n + 57.0);
        float d = Hash(n + 58.0);
        vec2 t  = f * f * (3.0 - 2.0 * f);
        vec2 dt = 6.0 * f - 6.0 * f * f;
        float res = a + (b - a) * t.x + (c - a) * t.y + (a - b + d - c) * t.x * t.y;
        float dx  = (b - a) * dt.x + (a - b + d - c) * dt.x * t.y;
        float dy  = (c - a) * dt.y + (a - b + d - c) * t.x * dt.y;
        return vec3(dx, dy, res);
      }

      vec3 FBM_DXY(vec2 p, vec2 flow, float ps, float df) {
        vec3 f = vec3(0.0);
        float tot = 0.0;
        float a = 1.0;
        for (int i = 0; i < k_fmbWaterSteps; i++) {
          p += flow;
          flow *= -0.75;
          vec3 v = SmoothNoise_DXY(p);
          f += v * a;
          p += v.xy * df;
          p *= 2.0;
          tot += a;
          a *= ps;
        }
        return f / tot;
      }

      // ===================== 水面法线 & 泡沫（移植自 water.glsl）=====================
      vec4 SampleWaterNormal(vec2 vUV, vec2 vFlowOffset, float fMag, float fFoam) {
        vec2 vFW = max(abs(dFdx(vUV)), abs(dFdy(vUV)));
        float fFW = max(vFW.x, vFW.y);
        float fScale = 1.0 / (1.0 + fFW * fFW * 2000.0);
        float fGA = 0.25 + fFoam * -1.5;
        vec3 dxy = FBM_DXY(vUV * 20.0, vFlowOffset * 20.0, 0.75 + fFoam * 0.25, fGA);
        fScale *= max(0.25, 1.0 - fFoam * 5.0);
        vec3 vB = mix(vec3(0.0, 1.0, 0.0), normalize(vec3(dxy.x, fMag, dxy.y)), fScale);
        return vec4(normalize(vB), dxy.z * fScale);
      }

      float SampleWaterFoam(vec2 vUV, vec2 vFlowOffset, float fFoam) {
        float f = FBM_DXY(vUV * 30.0, vFlowOffset * 50.0, 0.8, -0.5).z;
        float fA = 0.2;
        f = max(0.0, (f - fA) / fA);
        return pow(0.5, f);
      }

      vec4 SampleFlowingNormal(vec2 vUV, vec2 vFlowRate, float fFoam, float time, out float fOutFoamTex) {
        float fMag = 2.5 / (1.0 + dot(vFlowRate, vFlowRate) * 5.0);
        float t0 = fract(time);
        float t1 = fract(time + 0.5);
        float i0 = floor(time);
        float i1 = floor(time + 0.5);
        float o0 = t0 - 0.5;
        float o1 = t1 - 0.5;
        vec2 vUV0 = vUV + Hash2(i0);
        vec2 vUV1 = vUV + Hash2(i1);
        vec4 s0 = SampleWaterNormal(vUV0, vFlowRate * o0, fMag, fFoam);
        vec4 s1 = SampleWaterNormal(vUV1, vFlowRate * o1, fMag, fFoam);
        float w = abs(t0 - 0.5) * 2.0;
        float foam0 = SampleWaterFoam(vUV0, vFlowRate * o0 * 0.25, fFoam);
        float foam1 = SampleWaterFoam(vUV1, vFlowRate * o1 * 0.25, fFoam);
        vec4 result = mix(s0, s1, w);
        result.xyz = normalize(result.xyz);
        fOutFoamTex = mix(foam0, foam1, w);
        return result;
      }

      // ===================== 简化流速模型（替代原版地形相关的 GetFlowRate）=====================
      vec3 GetFlowRate(vec2 uv) {
        vec2 baseFlow = vec2(0.8, 0.2);
        float n1 = SmoothNoise(uv * 0.5);
        float n2 = SmoothNoise(uv * 0.5 + 100.0);
        vec2 noiseFlow = vec2(n1 - 0.5, n2 - 0.5);
        vec2 flow = baseFlow + noiseFlow * 0.4;
        float foam = length(noiseFlow) * 0.5;
        return vec3(flow * 0.6, foam);
      }

      // ===================== 光照工具（移植自 water.glsl）=====================
      vec3 GetFresnel(vec3 vView, vec3 vNormal, vec3 vR0, float fGloss) {
        float NdotV = max(0.0, dot(vView, vNormal));
        return vR0 + (vec3(1.0) - vR0) * pow(1.0 - NdotV, 5.0) * pow(fGloss, 20.0);
      }

      vec3 GetWaterExtinction(float dist) {
        // 距离单位是米，原版是场景单位（~0.3m），所以消光系数要小很多
        float fOpticalDepth = dist * 0.015;
        vec3 vExtinctCol = 1.0 - vec3(0.5, 0.4, 0.1);
        return exp2(-fOpticalDepth * vExtinctCol);
      }

      vec3 GetSkyReflection(vec3 reflDir, vec3 upDir, vec3 sunDir) {
        float upDot = clamp(dot(reflDir, upDir), 0.0, 1.0);
        // SDR 天空色：地平线偏白暖，天顶偏淡蓝
        vec3 skyHorizon = vec3(0.7, 0.75, 0.8);
        vec3 skyZenith  = vec3(0.4, 0.55, 0.7);
        vec3 sky = mix(skyHorizon, skyZenith, upDot);
        // 太阳附近暖色光晕
        float sunDot = max(dot(reflDir, sunDir), 0.0);
        sky += vec3(1.0, 0.9, 0.7) * pow(sunDot, 8.0) * 0.3;
        // 集中的太阳高光点
        sky += vec3(1.0, 0.95, 0.9) * pow(sunDot, 512.0) * 2.0;
        return sky;
      }

      // ===================== 主函数 =====================
      void main() {
        vec4 sceneColor = texture(colorTexture, v_textureCoordinates);

        // ---- 重建相机射线 ----
        vec3 camPos = czm_inverseView[3].xyz;
        vec2 ndc = v_textureCoordinates * 2.0 - 1.0;
        vec4 eyeP = czm_inverseProjection * vec4(ndc, 1.0, 1.0);
        eyeP /= eyeP.w;
        vec3 rd = normalize((czm_inverseView * vec4(normalize(eyeP.xyz), 0.0)).xyz);

        // ---- 场景深度（视空间 z-depth，与 VolumetricCloud 一致） ----
        float rawD = czm_unpackDepth(texture(depthTexture, v_textureCoordinates));
        float sceneViewZ = 1.0e8;
        if (rawD > 0.0) {
          vec4 ec = czm_windowToEyeCoordinates(gl_FragCoord.xy, rawD);
          sceneViewZ = -ec.z / ec.w;
        }

        // ---- 射线-水面平面求交 ----
        float denom = dot(rd, u_waterNormal);
        if (abs(denom) < 0.00001) { out_FragColor = sceneColor; return; }
        float waterT = dot(u_waterCenter - camPos, u_waterNormal) / denom;
        if (waterT < 0.0) { out_FragColor = sceneColor; return; }

        // 水面命中点 → 转换为视空间 z-depth 做对比
        vec3 hitPos = camPos + rd * waterT;
        float waterViewZ = -(czm_view * vec4(hitPos, 1.0)).z;

        // 地形比水面更近 → 地形露出水面
        if (waterViewZ >= sceneViewZ) {
          out_FragColor = sceneColor;
          return;
        }
        vec3 offset = hitPos - u_waterCenter;
        float uCoord = dot(offset, u_waterEast);
        float vCoord = dot(offset, u_waterNorth);

        // 矩形范围裁剪
        if (abs(uCoord) > u_waterExtent.x || abs(vCoord) > u_waterExtent.y) {
          out_FragColor = sceneColor;
          return;
        }

        // ---- 水面 UV（米 → 噪声空间） ----
        vec2 waterUV = vec2(uCoord, vCoord) * u_waveScale;
        float time = u_time * u_speed;

        // ---- 流速 & 法线（water.glsl 核心） ----
        vec3 flowAndFoam = GetFlowRate(waterUV);
        vec2 flowRate = flowAndFoam.xy;
        float foamAmount = clamp((flowAndFoam.z - 0.2) * 1.5, 0.0, 1.0);
        foamAmount = foamAmount * foamAmount * 0.5;

        float foamTex = 1.0;
        vec4 normalH = SampleFlowingNormal(waterUV, flowRate, foamAmount, time, foamTex);
        vec3 localN = normalH.xyz; // 切线空间: x=east, y=up, z=north

        // 切线空间 → 世界空间
        vec3 worldN = normalize(
          u_waterEast  * localN.x +
          u_waterNormal * localN.y +
          u_waterNorth  * localN.z
        );

        // ---- 光照方向 ----
        vec3 viewDir = normalize(camPos - hitPos);
        // 固定太阳方向（相对水面：偏西南方，仰角约45°），和原版 water.glsl 一致
        // 避免 czm_sunDirectionWC 因时间导致太阳在地平线下无光照
        vec3 sunDir = normalize(u_waterNormal * 0.7 - u_waterEast * 0.8 + u_waterNorth * 0.25);

        // ---- 菲涅尔（原版参数：F0=0.01, gloss=0.99） ----
        vec3 fresnel = GetFresnel(viewDir, worldN, vec3(0.01), 0.99);

        // ---- 反射：天空 + 太阳高光 ----
        vec3 reflDir  = reflect(-viewDir, worldN);
        vec3 reflColor = GetSkyReflection(reflDir, u_waterNormal, sunDir);

        // ---- 水面漫反射 + 高光 ----
        float fNdotL = clamp(dot(sunDir, worldN), 0.0, 1.0);
        vec3 sunCol = vec3(1.0, 0.9, 0.75);
        vec3 surfaceDiffuse = sunCol * fNdotL * 0.6 + vec3(0.35, 0.4, 0.45);
        // 太阳高光
        vec3 halfDir = normalize(viewDir + sunDir);
        float spec = pow(max(dot(worldN, halfDir), 0.0), 512.0);
        reflColor += sunCol * spec * 1.5;

        // ---- 折射：水下场景 + 消光 + inscatter ----
        float underwaterDist = max(sceneViewZ - waterViewZ, 0.0);
        vec3 extinction = GetWaterExtinction(underwaterDist);
        // 透射光 = 场景色 × 消光（浅水处保留地形原色）
        vec3 refractColor = sceneColor.rgb * extinction;
        // inscatter：水下散射，用偏绿的暖色避免过蓝
        float fSunDotV = dot(sunDir, rd);
        vec3 scatterTint = vec3(0.15, 0.25, 0.22); // 偏青绿而非纯蓝
        vec3 inscatter = scatterTint * (1.0 - exp(-underwaterDist * 0.008)) * (1.0 + fSunDotV * 0.5);
        refractColor += inscatter;
        // 深水兜底色（偏暗青绿）
        vec3 deepColor = vec3(0.04, 0.10, 0.12);
        refractColor = mix(refractColor, deepColor, clamp(1.0 - extinction.g, 0.0, 0.8));

        // ---- 合成 ----
        vec3 waterResult = mix(refractColor, reflColor, fresnel);

        // 岸边渐变
        float shoreBlend = smoothstep(0.0, 5.0, underwaterDist);
        vec3 finalColor = mix(sceneColor.rgb, waterResult, shoreBlend);

        out_FragColor = vec4(finalColor, 1.0);
      }
    `
  }

  /** 动态设置流速 */
  setSpeed(speed: number) {
    if (this.stage) (this.stage.uniforms as Record<string, number>)['u_speed'] = speed
  }

  /** 动态设置波浪密度 */
  setWaveScale(scale: number) {
    if (this.stage) (this.stage.uniforms as Record<string, number>)['u_waveScale'] = scale
  }

  /** 销毁水面效果，释放资源 */
  destroy() {
    if (this.stage && this.viewer) {
      this.viewer.scene.postProcessStages.remove(this.stage)
      if (!this.stage.isDestroyed()) this.stage.destroy()
      this.stage = null
    }
    if (this.viewer) {
      this.viewer.scene.requestRenderMode = this.prevRequestRenderMode
    }
    this.viewer = null
  }
}

/** 6-2-4 水面着色器 · component/Six/Cesium6_2_4Water.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, true)
    scope.check()
    // 千岛湖区域（浙江），地形起伏明显，岛屿从水中露出
    const WATER_RECT: [number, number, number, number] = [116.92, 27.48, 119.02, 29.58]
    const WATER_HEIGHT = 105 // 千岛湖正常水位约 108m，略低一些让岛屿露出

    // 必须 3D 模式：水面用 ECEF 坐标计算射线求交，哥伦布视图坐标系不匹配

    // 开启地形深度检测，让地形正确遮挡水面
    viewer.scene.globe.depthTestAgainstTerrain = true

    // 创建水面（PostProcessStage + 深度缓冲，水面效果移植自 water.glsl）
    const waterShader = new WaterShader(viewer, {
      rectangle: WATER_RECT,
      height: WATER_HEIGHT,
      speed: 1.0,
      waveScale: 0.02,
    })

    // 设置相机：俯瞰水面区域
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(118.97, 29.46, 3000),
      orientation: {
        heading: Cesium.Math.toRadians(10),
        pitch: Cesium.Math.toRadians(-30),
        roll: 0,
      },
    })
    scope.own(() => waterShader.destroy())
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

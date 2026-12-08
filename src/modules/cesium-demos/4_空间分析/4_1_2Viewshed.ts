import * as Cesium from 'cesium'

import { analysisScene } from '../common/analysisScene'
import { demoScope } from '../common/demoScope'

// Cesium 的阴影纹理尚未公开类型，集中声明本示例读取的内部字段。
type Shadow = Cesium.ShadowMap & {
  update(frame: unknown): void
  destroy(): void
  isDestroyed(): boolean
  _shadowMapTexture: unknown
  _shadowMapMatrix: Cesium.Matrix4
  _lightPositionEC: Cesium.Cartesian4
  _pointBias: { normalOffsetScale: number; depthBias: number; normalShadingSmooth: number }
  _distance: number
  _textureSize: Cesium.Cartesian2
}
type SceneInternals = Cesium.Scene & { context: unknown; _frameState: unknown }
class Analyser {
  readonly BEYONANALYSER_STATE = { PREPARE: 0, OPERATING: 1, END: 2 } as const
  handler: Cesium.ScreenSpaceEventHandler
  constructor(viewer: Cesium.Viewer) {
    this.handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas)
  }
  showTip(label: Cesium.Entity, show: boolean, position: Cesium.Cartesian3, message: string) {
    label.show = show
    label.position = new Cesium.ConstantPositionProperty(position)
    if (label.label) label.label.text = new Cesium.ConstantProperty(message)
  }
  destroy() {
    if (!this.handler.isDestroyed()) this.handler.destroy()
  }
}
function getCartesianByPosition(position: Cesium.Cartesian2, viewer: Cesium.Viewer) {
  const ray = viewer.camera.getPickRay(position)
  return ray ? viewer.scene.globe.pick(ray, viewer.scene) : undefined
}

interface ViewshedOptions {
  viewPosition?: Cesium.Cartesian3
  viewPositionEnd?: Cesium.Cartesian3
  viewDistance?: number
  viewHeading?: number
  viewPitch?: number
  horizontalViewAngle?: number
  verticalViewAngle?: number
  visibleAreaColor?: Cesium.Color
  invisibleAreaColor?: Cesium.Color
  enabled?: boolean
  softShadows?: boolean
  size?: number
  qdOffset?: number
  zdOffset?: number
}

interface GeometryInstanceWithColor extends Cesium.GeometryInstance {
  attributes: {
    color: Cesium.ColorGeometryInstanceAttribute
    show: Cesium.ShowGeometryInstanceAttribute
  }
}

/**
 * 可视域分析。
 *
 * @author Helsing
 * @date 2025/12/2
 * @alias Viewshed
 * @class
 * @param {Cesium.Viewer} viewer Cesium三维视窗。
 * @param {Object} options 选项。
 * @param {Cesium.Cartesian3} options.viewPosition 观测点位置。
 * @param {Cesium.Cartesian3} options.viewPositionEnd 最远观测点位置（如果设置了观测距离，这个属性可以不设置）。
 * @param {Number} options.viewDistance 观测距离（单位`米`，默认值100）。
 * @param {Number} options.viewHeading 航向角（单位`度`，默认值0）。
 * @param {Number} options.viewPitch 俯仰角（单位`度`，默认值0）。
 * @param {Number} options.horizontalViewAngle 可视域水平夹角（单位`度`，默认值90）。
 * @param {Number} options.verticalViewAngle 可视域垂直夹角（单位`度`，默认值60）。
 * @param {Cesium.Color} options.visibleAreaColor 可视区域颜色（默认值`绿色`）。
 * @param {Cesium.Color} options.invisibleAreaColor 不可视区域颜色（默认值`红色`）。
 * @param {Boolean} options.enabled 阴影贴图是否可用。
 * @param {Boolean} options.softShadows 是否启用柔和阴影。
 * @param {Boolean} options.size 每个阴影贴图的大小。
 */
class Viewshed extends Analyser {
  private viewer: Cesium.Viewer
  private viewPosition: Cesium.Cartesian3 | undefined
  private viewPositionEnd: Cesium.Cartesian3 | undefined
  private viewDistance: number
  private viewHeading: number
  private viewPitch: number
  private horizontalViewAngle: number
  private verticalViewAngle: number
  private visibleAreaColor: Cesium.Color
  private invisibleAreaColor: Cesium.Color
  private enabled: boolean
  private softShadows: boolean
  private size: number
  private options: ViewshedOptions
  private id: string
  private _resultTip: Cesium.Entity | undefined
  private posArray: Cesium.Cartesian3[] = []
  private _markers: Cesium.Entity[] = []
  private state: number

  private sketch: Cesium.Entity | null = null
  private frustumOutline: Cesium.Primitive | null = null
  private postStage: Cesium.PostProcessStage | null = null
  private lightCamera?: Cesium.Camera
  private shadowMap?: Shadow

  constructor(viewer: Cesium.Viewer, options: ViewshedOptions = {}) {
    super(viewer)
    this.viewer = viewer
    this.viewPosition = options.viewPosition
    this.viewPositionEnd = options.viewPositionEnd

    // 获取距离
    if (this.viewPosition && this.viewPositionEnd) {
      // 计算距离
      this.viewDistance = Cesium.Cartesian3.distance(this.viewPosition, this.viewPositionEnd)
    } else {
      // 根据传参或者默认确定距离
      this.viewDistance = options.viewDistance || 100.0
    }

    // 获取偏航角
    if (this.viewPosition && this.viewPositionEnd) {
      this.viewHeading = getHeading(this.viewPosition, this.viewPositionEnd)
    } else {
      this.viewHeading = options.viewHeading || 0.0
    }

    // 获取俯仰角
    if (this.viewPosition && this.viewPositionEnd) {
      this.viewPitch = getPitch(this.viewPosition, this.viewPositionEnd)
    } else {
      this.viewPitch = options.viewPitch || 0.0
    }

    this.horizontalViewAngle = options.horizontalViewAngle || 90.0 // 水平夹角
    this.verticalViewAngle = options.verticalViewAngle || 60.0 // 垂直夹角
    this.visibleAreaColor = options.visibleAreaColor || Cesium.Color.GREEN // 可见
    this.invisibleAreaColor = options.invisibleAreaColor || Cesium.Color.RED // 不可见色
    this.enabled = typeof options.enabled === 'boolean' ? options.enabled : true
    this.softShadows = typeof options.softShadows === 'boolean' ? options.softShadows : true // 是否启用柔和阴影
    this.size = options.size || 2048 // 每个阴影贴图的大小

    this.options = options
    this.id = Cesium.createGuid() // 创建一个唯一id
    this._resultTip = this.viewer.entities.add({
      id: this.id,
      label: {
        fillColor: Cesium.Color.YELLOW,
        showBackground: true,
        font: '14px monospace',
        horizontalOrigin: Cesium.HorizontalOrigin.LEFT,
        verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
        pixelOffset: new Cesium.Cartesian2(0, -10),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
        // heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      },
    })
    this.state = this.BEYONANALYSER_STATE.PREPARE

    this.action()
  }

  private action(): void {
    const ellipsoid = this.viewer.scene.globe.ellipsoid

    this.handler!.setInputAction((movement: Cesium.ScreenSpaceEventHandler.PositionedEvent) => {
      // 获取当前鼠标位置
      let cartesian = getCartesianByPosition(movement.position, this.viewer)

      // 处理起点和终点的偏移
      if (this._markers.length == 0) {
        if (cartesian) {
          const temp1 = Cesium.Cartographic.fromCartesian(cartesian)
          let h1: number
          if (this.options.qdOffset) {
            h1 = temp1.height + this.options.qdOffset
          } else {
            h1 = temp1.height + 1
          }
          const cartographictemp = Cesium.Cartographic.fromDegrees(
            (temp1.longitude / Math.PI) * 180,
            (temp1.latitude / Math.PI) * 180,
            h1,
          )
          cartesian = ellipsoid.cartographicToCartesian(cartographictemp)
        }
      } else if (this._markers.length == 1) {
        if (cartesian) {
          const temp1 = Cesium.Cartographic.fromCartesian(cartesian)
          let h1: number
          if (this.options.zdOffset) {
            h1 = temp1.height + this.options.zdOffset
          } else {
            h1 = temp1.height + 1
          }
          const cartographictemp = Cesium.Cartographic.fromDegrees(
            (temp1.longitude / Math.PI) * 180,
            (temp1.latitude / Math.PI) * 180,
            h1,
          )
          cartesian = ellipsoid.cartographicToCartesian(cartographictemp)
        }
      }

      if (!cartesian) {
        return
      }

      // 重复点击同一点会使视锥远近裁剪面重合，继续等待有效终点。
      const origin = this.posArray[0]
      if (origin && !(Cesium.Cartesian3.distance(origin, cartesian) >= 1)) return
      this.posArray.push(cartesian)
      if (this._markers.length == 0) {
        const startSphere = this.viewer.entities.add({
          position: cartesian,
          ellipsoid: {
            radii: new Cesium.Cartesian3(1.0, 1.0, 1.0),
            material: Cesium.Color.BLUE,
          },
          label: {
            text: '视线起点',
            fillColor: Cesium.Color.YELLOW,
            pixelOffset: new Cesium.Cartesian2(0, -20),
            scale: 0.5,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
          },
        })
        this._markers.push(startSphere)
        this.state = this.BEYONANALYSER_STATE.OPERATING
      } else if (this._markers.length == 1) {
        const redSphere = this.viewer.entities.add({
          position: cartesian,
          // ellipsoid: {
          //   radii: new Cesium.Cartesian3(1.0, 1.0, 1.0),
          //   material: Cesium.Color.RED,
          // },
          label: {
            text: '视线终点',
            fillColor: Cesium.Color.YELLOW,
            pixelOffset: new Cesium.Cartesian2(0, -20),
            scale: 0.5,
            disableDepthTestDistance: Number.POSITIVE_INFINITY,
          },
        })
        this._markers.push(redSphere)

        this.viewPosition = this.posArray[0]! // 起点
        this.viewPositionEnd = cartesian // 终点
        this.viewDistance = this.viewPositionEnd
          ? Cesium.Cartesian3.distance(this.viewPosition, this.viewPositionEnd)
          : this.options.viewDistance || 100.0
        this.viewHeading = this.viewPositionEnd
          ? getHeading(this.viewPosition, this.viewPositionEnd)
          : this.options.viewHeading || 0.0
        this.viewPitch = this.viewPositionEnd
          ? getPitch(this.viewPosition, this.viewPositionEnd)
          : this.options.viewPitch || 0.0

        this.state = this.BEYONANALYSER_STATE.END
        if (this.handler) {
          this.handler.destroy() // 清除事件
        }

        this.remove()
        this.update()
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK)

    //移动
    let info: string
    this.handler!.setInputAction((movement: Cesium.ScreenSpaceEventHandler.MotionEvent) => {
      const cartesian = getCartesianByPosition(movement.endPosition, this.viewer)
      if (cartesian && this._resultTip) {
        if (this.state === this.BEYONANALYSER_STATE.PREPARE) {
          info = '点击设定起点'
          this.showTip(this._resultTip, true, cartesian, info)
        } else if (this.state === this.BEYONANALYSER_STATE.OPERATING) {
          info = '点击设定终点'
          this.showTip(this._resultTip, true, cartesian, info)
        }
      }
    }, Cesium.ScreenSpaceEventType.MOUSE_MOVE)
  }

  remove(): boolean {
    for (let index = 0; index < this._markers.length; index++) {
      const element = this._markers[index]
      if (element && this.viewer.entities.contains(element)) {
        this.viewer.entities.remove(element)
      }
    }
    this._markers = []
    if (this._resultTip && this.viewer?.entities?.contains(this._resultTip)) {
      this.viewer.entities.remove(this._resultTip)
    }
    this._resultTip = undefined
    return true
  }

  add = () => {
    this.createLightCamera()
    this.createShadowMap()
    this.createPostStage()
    this.drawFrustumOutline()
    this.drawSketch()
  }

  update(): void {
    this.clear()
    this.add()
  }

  clear = () => {
    // 视网
    if (this.sketch) {
      this.viewer.entities.removeById(this.sketch.id)
      this.sketch = null
    }
    // 视锥线
    if (this.frustumOutline) {
      this.viewer.scene.primitives.remove(this.frustumOutline)
      this.frustumOutline = null
    }
    if (this.postStage) {
      this.viewer.scene.postProcessStages.remove(this.postStage)
      this.postStage = null
    }
  }

  //创建相机
  private createLightCamera(): void {
    this.lightCamera = new Cesium.Camera(this.viewer.scene)
    if (this.viewPosition) {
      this.lightCamera.position = this.viewPosition
    }

    this.lightCamera.frustum.near = this.viewDistance * 0.001
    this.lightCamera.frustum.far = this.viewDistance
    const hr = Cesium.Math.toRadians(this.horizontalViewAngle)
    const vr = Cesium.Math.toRadians(this.verticalViewAngle)
    const aspectRatio =
      (this.viewDistance * Math.tan(hr / 2) * 2) / (this.viewDistance * Math.tan(vr / 2) * 2)
    if (this.lightCamera.frustum instanceof Cesium.PerspectiveFrustum) {
      this.lightCamera.frustum.aspectRatio = aspectRatio
      if (hr > vr) {
        this.lightCamera.frustum.fov = hr
      } else {
        this.lightCamera.frustum.fov = vr
      }
    }
    if (this.viewPosition) {
      this.lightCamera.setView({
        destination: this.viewPosition,
        orientation: {
          heading: Cesium.Math.toRadians(this.viewHeading || 0),
          pitch: Cesium.Math.toRadians(this.viewPitch || 0),
          roll: 0,
        },
      })
    }
  }

  //创建阴影贴图
  private createShadowMap(): void {
    if (!this.lightCamera) return

    // context: this.viewer.scene.context,
    // lightCamera: this.lightCamera,
    // enabled: this.enabled,
    // isPointLight: true,
    // pointLightRadius: this.viewDistance,
    // cascadesEnabled: false,
    // size: this.size,
    // softShadows: this.softShadows,
    // normalOffset: false,
    // fromLightSource: false,

    const ShadowMap = Cesium.ShadowMap as unknown as new (
      options: Record<string, unknown>,
    ) => Shadow
    this.shadowMap = new ShadowMap({
      context: (this.viewer.scene as SceneInternals).context,
      lightCamera: this.lightCamera,
      enabled: this.enabled,
      isPointLight: true,
      pointLightRadius: this.viewDistance,
      cascadesEnabled: false,
      size: this.size,
      softShadows: this.softShadows,
      normalOffset: false,
      fromLightSource: false,
    }) as Shadow
    // this.shadowMap.enabled = this.enabled;
    // this.shadowMap.size = this.size;
    // this.shadowMap.softShadows = this.softShadows;

    this.viewer.scene.shadowMap = this.shadowMap
    // 启用地形阴影
    this.viewer.scene.globe.shadows = Cesium.ShadowMode.ENABLED
  }

  private createPostStage(): void {
    if (!this.lightCamera || !this.shadowMap) return

    // 将shader代码单独提取为常量，提高可读性和可维护性
    const SHADER_SOURCE = `
    #version 300 es

#ifdef USE_CUBE_MAP_SHADOW
#define USE_CUBE_MAP_SHADOW true
#endif

precision highp float;
precision highp sampler2D;
precision highp samplerCube;

uniform sampler2D colorTexture;
uniform sampler2D depthTexture;
in vec2 v_textureCoordinates;
uniform mat4 camera_projection_matrix;
uniform mat4 camera_view_matrix;
uniform samplerCube shadowMap_textureCube;
uniform mat4 shadowMap_matrix;
uniform vec4 shadowMap_lightPositionEC;
uniform vec4 shadowMap_normalOffsetScaleDistanceMaxDistanceAndDarkness;
uniform vec4 shadowMap_texelSizeDepthBiasAndNormalShadingSmooth;
uniform float helsing_viewDistance; 
uniform vec4 helsing_visibleAreaColor;
uniform vec4 helsing_invisibleAreaColor;

layout(location = 0) out vec4 fragColor;

struct zx_shadowParameters
{
    vec3 texCoords;
    float depthBias;
    float depth;
    float nDotL;
    vec2 texelStepSize;
    float normalShadingSmooth;
    float darkness;
};

float czm_shadowVisibility(samplerCube shadowMap, zx_shadowParameters shadowParameters)
{
    float depthBias = shadowParameters.depthBias;
    float depth = shadowParameters.depth;
    float nDotL = shadowParameters.nDotL;
    float normalShadingSmooth = shadowParameters.normalShadingSmooth;
    float darkness = shadowParameters.darkness;
    vec3 uvw = shadowParameters.texCoords;
    depth -= depthBias;
    float visibility = czm_shadowDepthCompare(shadowMap, uvw, depth);
    return czm_private_shadowVisibility(visibility, nDotL, normalShadingSmooth, darkness);
}

vec4 getPositionEC(){
    return czm_windowToEyeCoordinates(gl_FragCoord);
}

vec3 getNormalEC(){
    return vec3(1.);
}

vec4 toEye(vec2 uv, float depth){
    vec2 xy = vec2((uv.x * 2.0 - 1.0), (uv.y * 2.0 - 1.0));
    vec4 posInCamera = czm_inverseProjection * vec4(xy, depth, 1.0);
    posInCamera = posInCamera / posInCamera.w;
    return posInCamera;
}

vec3 pointProjectOnPlane(vec3 planeNormal, vec3 planeOrigin, vec3 point){
    vec3 v01 = point - planeOrigin;
    float d = dot(planeNormal, v01);
    return (point - planeNormal * d);
}

float getDepth(vec4 depth){
    float z_window = czm_unpackDepth(depth);
    z_window = czm_reverseLogDepth(z_window);
    float n_range = czm_depthRange.near;
    float f_range = czm_depthRange.far;
    return (2.0 * z_window - n_range - f_range) / (f_range - n_range);
}

float shadow(vec4 positionEC){
    vec3 normalEC = getNormalEC();
    zx_shadowParameters shadowParameters;
    shadowParameters.texelStepSize = shadowMap_texelSizeDepthBiasAndNormalShadingSmooth.xy;
    shadowParameters.depthBias = shadowMap_texelSizeDepthBiasAndNormalShadingSmooth.z;
    shadowParameters.normalShadingSmooth = shadowMap_texelSizeDepthBiasAndNormalShadingSmooth.w;
    shadowParameters.darkness = shadowMap_normalOffsetScaleDistanceMaxDistanceAndDarkness.w;
    
    vec3 directionEC = positionEC.xyz - shadowMap_lightPositionEC.xyz;
    float distance = length(directionEC);
    directionEC = normalize(directionEC);
    float radius = shadowMap_lightPositionEC.w;
    
    if(distance > radius)
    {
        return 2.0;
    }
    
    vec3 directionWC = czm_inverseViewRotation * directionEC;
    shadowParameters.depth = distance / radius - 0.0003;
    shadowParameters.nDotL = clamp(dot(normalEC, -directionEC), 0.0, 1.0);
    shadowParameters.texCoords = directionWC;
    float visibility = czm_shadowVisibility(shadowMap_textureCube, shadowParameters);
    return visibility;
}

bool visible(vec4 result)
{
    result.x /= result.w;
    result.y /= result.w;
    result.z /= result.w;
    return result.x >= -1.0 && result.x <= 1.0
        && result.y >= -1.0 && result.y <= 1.0
        && result.z >= -1.0 && result.z <= 1.0;
}

void main(){
    // 使用 texture() 替代 texture2D()
    fragColor = texture(colorTexture, v_textureCoordinates);
    
    // 使用 texture() 替代 texture2D()
    float depth = getDepth(texture(depthTexture, v_textureCoordinates));
    
    // 视角 = (纹理坐标, 深度)
    vec4 viewPos = toEye(v_textureCoordinates, depth);
    
    // 世界坐标
    vec4 wordPos = czm_inverseView * viewPos;
    
    // 虚拟相机中坐标
    vec4 vcPos = camera_view_matrix * wordPos;
    float near = 0.001 * helsing_viewDistance;
    float dis = length(vcPos.xyz);
    
    if(dis > near && dis < helsing_viewDistance){
        // 透视投影
        vec4 posInEye = camera_projection_matrix * vcPos;
        
        if(visible(posInEye)){
            float vis = shadow(viewPos);
            if(vis > 0.3){
                fragColor = mix(fragColor, helsing_visibleAreaColor, 0.5);
            } else {
                fragColor = mix(fragColor, helsing_invisibleAreaColor, 0.5);
            }
        }
    }
}`

    // 创建uniforms提供器对象，避免重复代码
    const uniforms = {
      shadowMap_textureCube: this.createUniformProvider(() => this.shadowMap?._shadowMapTexture),
      shadowMap_matrix: this.createUniformProvider(() => this.shadowMap?._shadowMapMatrix),
      shadowMap_lightPositionEC: this.createUniformProvider(() => this.shadowMap?._lightPositionEC),
      shadowMap_normalOffsetScaleDistanceMaxDistanceAndDarkness: () =>
        this.getShadowMapBiasUniform(),
      shadowMap_texelSizeDepthBiasAndNormalShadingSmooth: () => this.getShadowMapTexelUniform(),
      camera_projection_matrix: () => this.lightCamera!.frustum.projectionMatrix,
      camera_view_matrix: () => this.lightCamera!.viewMatrix,
      helsing_viewDistance: () => this.viewDistance,
      helsing_visibleAreaColor: this.visibleAreaColor,
      helsing_invisibleAreaColor: this.invisibleAreaColor,
    }

    const postStage = new Cesium.PostProcessStage({
      fragmentShader: SHADER_SOURCE,
      uniforms,
    })

    this.postStage = this.viewer.scene.postProcessStages.add(postStage) as Cesium.PostProcessStage
  }

  /**
   * 创建uniform提供器函数
   */
  private createUniformProvider<T>(getter: () => T | null): () => T | null {
    return () => {
      if (!this.shadowMap) return null
      this.shadowMap.update((this.viewer.scene as SceneInternals)._frameState)
      return getter()
    }
  }

  /**
   * 获取阴影贴图偏置uniform
   */
  private getShadowMapBiasUniform(): Cesium.Cartesian4 {
    if (!this.shadowMap) return Cesium.Cartesian4.ZERO

    const bias = this.shadowMap._pointBias
    return Cesium.Cartesian4.fromElements(
      bias.normalOffsetScale,
      this.shadowMap._distance,
      this.shadowMap.maximumDistance,
      0.0,
    )
  }

  /**
   * 获取阴影贴图像素uniform
   */
  private getShadowMapTexelUniform(): Cesium.Cartesian4 {
    if (!this.shadowMap) return Cesium.Cartesian4.ZERO

    const bias = this.shadowMap._pointBias
    const texelSize = {
      x: 1.0 / this.shadowMap._textureSize.x,
      y: 1.0 / this.shadowMap._textureSize.y,
    }

    return Cesium.Cartesian4.fromElements(
      texelSize.x,
      texelSize.y,
      bias.depthBias,
      bias.normalShadingSmooth,
    )
  }

  //创建视锥线
  private drawFrustumOutline(): void {
    if (!this.lightCamera || !this.viewPosition) return

    const scratchRight = new Cesium.Cartesian3()
    const scratchRotation = new Cesium.Matrix3()
    const scratchOrientation = new Cesium.Quaternion()
    const direction = this.lightCamera.directionWC
    const up = this.lightCamera.upWC
    let right = this.lightCamera.rightWC
    right = Cesium.Cartesian3.negate(right, scratchRight)
    const rotation = scratchRotation
    Cesium.Matrix3.setColumn(rotation, 0, right, rotation)
    Cesium.Matrix3.setColumn(rotation, 1, up, rotation)
    Cesium.Matrix3.setColumn(rotation, 2, direction, rotation)
    const orientation = Cesium.Quaternion.fromRotationMatrix(rotation, scratchOrientation)

    const instance: GeometryInstanceWithColor = new Cesium.GeometryInstance({
      geometry: new Cesium.FrustumOutlineGeometry({
        frustum: this.lightCamera.frustum as Cesium.PerspectiveFrustum,
        origin: this.viewPosition,
        orientation: orientation,
      }),
      id: Math.random().toString(36).substr(2),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(Cesium.Color.YELLOWGREEN),
        show: new Cesium.ShowGeometryInstanceAttribute(true),
      },
    }) as GeometryInstanceWithColor

    this.frustumOutline = this.viewer.scene.primitives.add(
      new Cesium.Primitive({
        geometryInstances: [instance],
        appearance: new Cesium.PerInstanceColorAppearance({
          flat: true,
          translucent: false,
        }),
      }),
    )
  }

  //创建视网
  private drawSketch(): void {
    if (!this.viewPosition) return

    this.sketch = this.viewer.entities.add({
      name: 'sketch',
      position: this.viewPosition,
      orientation: Cesium.Transforms.headingPitchRollQuaternion(
        this.viewPosition,
        Cesium.HeadingPitchRoll.fromDegrees(
          this.viewHeading - this.horizontalViewAngle,
          this.viewPitch,
          0.0,
        ),
      ),
      ellipsoid: {
        radii: new Cesium.Cartesian3(this.viewDistance, this.viewDistance, this.viewDistance),
        minimumClock: Cesium.Math.toRadians(-this.horizontalViewAngle / 2),
        maximumClock: Cesium.Math.toRadians(this.horizontalViewAngle / 2),
        minimumCone: Cesium.Math.toRadians(this.verticalViewAngle + 7.75),
        maximumCone: Cesium.Math.toRadians(180 - this.verticalViewAngle - 7.75),
        fill: false,
        outline: true,
        subdivisions: 256,
        stackPartitions: 64,
        slicePartitions: 64,
        outlineColor: Cesium.Color.YELLOWGREEN,
      } as Cesium.EllipsoidGraphics.ConstructorOptions,
    })
  }

  // 销毁方法
  override destroy(): void {
    this.clear()
    if (this.shadowMap && !this.shadowMap.isDestroyed()) this.shadowMap.destroy()
    this.remove()
    super.destroy()
  }
}

//获取偏航角
function getHeading(fromPosition: Cesium.Cartesian3, toPosition: Cesium.Cartesian3): number {
  const finalPosition = new Cesium.Cartesian3()
  const matrix4 = Cesium.Transforms.eastNorthUpToFixedFrame(fromPosition)
  Cesium.Matrix4.inverse(matrix4, matrix4)
  Cesium.Matrix4.multiplyByPoint(matrix4, toPosition, finalPosition)
  Cesium.Cartesian3.normalize(finalPosition, finalPosition)
  return Cesium.Math.toDegrees(Math.atan2(finalPosition.x, finalPosition.y))
}

//获取俯仰角
function getPitch(fromPosition: Cesium.Cartesian3, toPosition: Cesium.Cartesian3): number {
  const finalPosition = new Cesium.Cartesian3()
  const matrix4 = Cesium.Transforms.eastNorthUpToFixedFrame(fromPosition)
  Cesium.Matrix4.inverse(matrix4, matrix4)
  Cesium.Matrix4.multiplyByPoint(matrix4, toPosition, finalPosition)
  Cesium.Cartesian3.normalize(finalPosition, finalPosition)
  return Cesium.Math.toDegrees(Math.asin(finalPosition.z))
}

/** 4-1-2 可视域分析 · component/Four/Cesium4_1_2VisualCapability.vue */
export default async function start(viewer: Cesium.Viewer, signal?: AbortSignal) {
  const scope = demoScope(viewer, signal)
  try {
    await analysisScene(viewer, scope, true)
    scope.check()
    const scene = viewer.scene,
      previous = scene.shadowMap,
      shadows = scene.globe.shadows
    viewer.camera.setView({ destination: Cesium.Cartesian3.fromDegrees(98.717, 27.78, 11000) })
    const analysis = new Viewshed(viewer, { qdOffset: 2, zdOffset: 2 })
    scope.own(() => {
      if (viewer.isDestroyed()) return
      scene.shadowMap = previous
      scene.globe.shadows = shadows
      analysis.destroy()
    })
    return scope.cancel
  } catch (error) {
    scope.cancel()
    throw error
  }
}

// 原 Vue 脚本对照，保留原注释和独立 Viewer 的初始化参数。
// import * as Cesium from 'cesium';
// import { onBeforeUnmount, onMounted, onUnmounted } from 'vue';
//
// import { dCesiumMap } from '@/views/Cesium/map/CesiumMap';
//
// import viewshed from '../../typescript/viewshed';
//
// let dMap: dCesiumMap | undefined;
// onMounted(() => {
//   dMap = new dCesiumMap('custom1-1-1Container', {
//     initImageryLayer: true,
//     sceneMode: Cesium.SceneMode.SCENE3D,
//   });
//   if (!dMap.viewer) return;
//   const viewer: Cesium.Viewer = dMap.viewer;
//   console.log('viewer', viewer);
//   dMap.viewer.scene.terrainProvider = new Cesium.EllipsoidTerrainProvider({});
//   // 也可以是Nginx代理的
//   dMap.viewer.scene.setTerrain(
//     new Cesium.Terrain(Cesium.CesiumTerrainProvider.fromUrl('http://data.mars3d.cn/terrain'))
//   );
//   dMap.changeImageryLayers('gd_3', 'https://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}');
//
//   viewer.scene.globe.depthTestAgainstTerrain = true;
//
//   const viewsheds = [];
//
//   const options = {
//     qdOffset: 2,
//     zdOffset: 2,
//   };
//
//   const viewshed2 = new viewshed(viewer, options);
//   viewsheds.push(viewshed2);
// });
//
// onUnmounted(() => {
//   dMap = undefined;
// });
//
// onBeforeUnmount(() => {
//   if (dMap) {
//     dMap.destroy();
//     dMap = undefined;
//   }
// });

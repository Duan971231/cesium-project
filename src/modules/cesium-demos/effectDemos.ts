import {
  Cartesian3,
  Color,
  HeadingPitchRange,
  Math as CesiumMath,
  Matrix3,
  Matrix4,
  PerspectiveFrustum,
  Quaternion,
  Rectangle,
} from 'cesium'
import { ref } from 'vue'

import { createDynamicWall } from '@/modules/effects/createDynamicWall'
import { createSceneBackground } from '@/modules/effects/createSceneBackground'
import { createViewFrustum } from '@/modules/effects/createViewFrustum'
import { createWeatherEffect, type WeatherEffect } from '@/modules/effects/createWeatherEffect'
import { createVideoTexture } from '@/modules/media/createVideoTexture'

import type { DemoControl, StartDemo } from './demoTypes'
import {
  addReferenceSatellite,
  createReferenceBoxes,
  createReferenceFire,
  createReferenceFlowingStrip,
  createReferenceRipple,
  createReferenceSweep,
  createReferenceWater,
} from './referenceEffects'
import { referenceAsset } from './sampleLocation'

function speedControl(initial: number, change: (speed: number) => void): DemoControl {
  const speed = ref(initial)
  return {
    type: 'range',
    label: '动画速度',
    min: 0,
    max: 3,
    step: 0.1,
    value: () => speed.value,
    change(value) {
      speed.value = value
      change(value)
    },
  }
}

const flowingLine: StartDemo = ({ viewer, own }) => {
  own(addReferenceSatellite(viewer.scene))
  const broad = createReferenceFlowingStrip(
    viewer.scene,
    [100, 30, 250000, 80, 30, 250000, 80, 31, 250000, 100, 31, 250000],
    referenceAsset('images/line.png'),
    1 / 3,
  )
  own(broad)
  const narrow = createReferenceFlowingStrip(
    viewer.scene,
    [100, 40, 250000, 80, 40, 250000, 80, 40.1, 250000, 100, 40.1, 250000],
    referenceAsset('images/line1.png'),
    1,
  )
  own(narrow)
  viewer.camera.setView({ destination: Rectangle.fromDegrees(76, 25, 104, 44) })
  return [
    speedControl(1, (speed) => {
      broad.setSpeed(speed / 3)
      narrow.setSpeed(speed)
    }),
  ]
}

const wall: StartDemo = ({ viewer, own }) => {
  own(addReferenceSatellite(viewer.scene))
  const line = createDynamicWall(viewer.scene, {
    positions: Cartesian3.fromDegreesArray([
      104.0185546875, 30.66235300961486, 104.01589393615723, 30.65652022496456, 104.029541015625,
      30.65053940942565, 104.0397548675537, 30.65777541087788, 104.03829574584961,
      30.66604446357028, 104.0255069732666, 30.667963963897005, 104.0185546875, 30.66235300961486,
    ]),
    maximumHeights: Array<number>(7).fill(200),
    color: Color.YELLOW,
    texture: referenceAsset('images/jt.png'),
    speed: 2 / 3,
  })
  own(line)
  viewer.camera.setView({ destination: Cartesian3.fromDegrees(104.02, 30.655, 5000) })
  return [speedControl(1, (speed) => line.setSpeed((speed * 2) / 3))]
}

const ripple: StartDemo = ({ viewer, own }) => {
  const wave = createReferenceRipple(viewer.scene)
  own(wave)
  viewer.camera.setView({
    destination: Cartesian3.fromDegrees(116.36485552299206, 39.99754814959118, 3900),
  })
  return [speedControl(1, (speed) => wave.setSpeed(speed / 3))]
}

const water: StartDemo = ({ viewer, own, report }) => {
  own(addReferenceSatellite(viewer.scene))
  const surface = createReferenceWater(viewer.scene)
  own(surface)
  viewer.camera.setView({ destination: Cartesian3.fromDegrees(90.5, 29.5, 60_000) })
  report('使用原示例水面范围与法线贴图。')
  return [speedControl(1, surface.setSpeed)]
}

const weather: StartDemo = ({ viewer, own }) => {
  const initial = 'snow'
  const kind = ref<WeatherEffect>(initial)
  const strength = ref(1)
  const weather = createWeatherEffect(viewer.scene, initial, strength.value)
  own(weather)
  own(addReferenceSatellite(viewer.scene))
  viewer.camera.setView({ destination: Rectangle.fromDegrees(105, 17, 127, 34) })
  return [
    {
      type: 'select',
      label: '天气',
      options: [
        { value: 'rain', label: '雨' },
        { value: 'snow', label: '雪' },
        { value: 'fog', label: '雾' },
      ],
      value: () => kind.value,
      change(value) {
        if (value === 'rain' || value === 'snow' || value === 'fog') {
          kind.value = value
          weather.setKind(value)
        }
      },
    },
    {
      type: 'range',
      label: '强度',
      min: 0,
      max: 1,
      step: 0.05,
      value: () => strength.value,
      change(value) {
        strength.value = value
        weather.setStrength(value)
      },
    },
  ]
}

const sweep: StartDemo = ({ viewer, own }) => {
  const sweep = createReferenceSweep(viewer, Cartesian3.fromDegrees(114.40372, 30.52252))
  own(sweep)
  viewer.camera.setView({ destination: Cartesian3.fromDegrees(114.40372, 30.52252, 2000) })
  return [speedControl(1, sweep.setSpeed)]
}

const fire: StartDemo = ({ viewer, own }) => {
  own(createReferenceFire(viewer))
  viewer.camera.setView({ destination: Cartesian3.fromDegrees(-117.16, 32.71, 1500) })
  return []
}

const frustum: StartDemo = ({ viewer, own }) => {
  const origin = Cartesian3.fromDegrees(120, 30, 1000)
  const target = Cartesian3.fromDegrees(125, 30)
  const direction = Cartesian3.normalize(
    Cartesian3.subtract(target, origin, new Cartesian3()),
    new Cartesian3(),
  )
  const normal = viewer.scene.ellipsoid.geodeticSurfaceNormal(origin, new Cartesian3())
  const left = Cartesian3.normalize(
    Cartesian3.cross(normal, direction, new Cartesian3()),
    new Cartesian3(),
  )
  const up = Cartesian3.cross(direction, left, new Cartesian3())
  const rotation = new Matrix3()
  Matrix3.setColumn(rotation, 0, left, rotation)
  Matrix3.setColumn(rotation, 1, up, rotation)
  Matrix3.setColumn(rotation, 2, direction, rotation)
  own(
    createViewFrustum(viewer.scene, {
      origin,
      orientation: Quaternion.fromRotationMatrix(rotation),
      color: Color.RED,
      outlineColor: Color.WHITE,
      fillOpacity: 0.3,
      frustum: new PerspectiveFrustum({
        fov: CesiumMath.toRadians(30),
        aspectRatio: 1.4,
        near: 10,
        far: 5000,
      }),
    }),
  )
  viewer.camera.lookAt(
    Cartesian3.fromDegrees(120.022, 30, 850),
    new HeadingPitchRange(0, -0.38, 6500),
  )
  viewer.camera.lookAtTransform(Matrix4.IDENTITY)
  return []
}

const background: StartDemo = ({ viewer, own }) => {
  const kind = ref('skybox')
  const face = (axis: string) => referenceAsset(`SkyBox/tycho2t3_80_${axis}.jpg`)
  let active: ReturnType<typeof createSceneBackground> | undefined
  function apply(value: string) {
    active?.destroy()
    kind.value = value
    active =
      value === 'skybox'
        ? createSceneBackground(viewer.scene, {
            sources: {
              positiveX: face('px'),
              negativeX: face('mx'),
              positiveY: face('py'),
              negativeY: face('my'),
              positiveZ: face('pz'),
              negativeZ: face('mz'),
            },
            hideAtmosphere: true,
          })
        : createSceneBackground(viewer.scene, {
            color: Color.fromCssColorString('#332a52'),
            hideAtmosphere: true,
          })
  }
  own({ destroy: () => active?.destroy() })
  apply(kind.value)
  viewer.camera.setView({ destination: Cartesian3.fromDegrees(-95.166493, 39.9060534, 20_000_000) })
  return [
    {
      type: 'select',
      label: '背景',
      value: () => kind.value,
      change: apply,
      options: [
        { value: 'skybox', label: '星空盒' },
        { value: 'solid', label: '纯色背景' },
      ],
    },
  ]
}

const geometry: StartDemo = ({ viewer, own, report }) => {
  own(createReferenceBoxes(viewer.scene))
  own(createReferenceBoxes(viewer.scene, true))
  viewer.camera.setView({
    destination: Cartesian3.fromDegrees(118.5, 36.4, 145_000),
    orientation: { heading: 0, pitch: CesiumMath.toRadians(-60), roll: 0 },
  })
  report('三组原版实心盒与线框盒，尺寸为 18 千米。')
  return []
}

function drawVideo(ctx: CanvasRenderingContext2D, time: number) {
  ctx.fillStyle = '#142335'
  ctx.fillRect(0, 0, 640, 360)
  ctx.fillStyle = '#284f56'
  ctx.fillRect(24, 46, 592, 260)
  ctx.strokeStyle = '#b0d0cc'
  ctx.lineWidth = 18
  ctx.beginPath()
  ctx.moveTo(24, 192)
  ctx.lineTo(316, 192)
  ctx.lineTo(440, 243)
  ctx.lineTo(616, 243)
  ctx.stroke()
  ctx.fillStyle = '#50d0ad'
  ctx.fillRect(65 + ((time * 75) % 495), (time * 75) % 495 > 310 ? 230 : 177, 32, 25)
  ctx.fillStyle = '#eef7ff'
  ctx.font = '20px sans-serif'
  ctx.fillText('园区实时样例', 24, 30)
  ctx.fillText(`${time.toFixed(1)} s`, 24, 335)
}

const video: StartDemo = ({ viewer, own, signal, report }) => {
  const element = document.createElement('video')
  element.muted = true
  element.playsInline = true
  element.loop = true
  element.src = referenceAsset('video.mp4')
  let sourceUrl: string | undefined
  let stopLive: (() => void) | undefined
  own({
    destroy() {
      element.pause()
      element.srcObject = null
      element.removeAttribute('src')
      element.load()
      stopLive?.()
      if (sourceUrl) URL.revokeObjectURL(sourceUrl)
    },
  })
  own(
    createVideoTexture(
      viewer,
      element,
      Cartesian3.fromDegreesArray([115, 35, 115, 36, 114, 36, 114, 35]),
      8,
    ),
  )
  viewer.camera.setView({ destination: Rectangle.fromDegrees(113.5, 34.8, 115.5, 36.2) })

  async function play() {
    try {
      await element.play()
    } catch {
      if (!signal.aborted) report('无法播放，请选择浏览器支持的视频文件或重新启动样例。')
    }
  }

  async function live() {
    stopLive?.()
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 360
    const ctx = canvas.getContext('2d')
    if (!ctx || typeof canvas.captureStream !== 'function') {
      report('当前浏览器无法生成样例流，可以选择本地视频。')
      return
    }
    element.removeAttribute('src')
    if (sourceUrl) URL.revokeObjectURL(sourceUrl)
    sourceUrl = undefined
    drawVideo(ctx, 0)
    const started = performance.now()
    const timer = setInterval(() => drawVideo(ctx, (performance.now() - started) / 1000), 66)
    const stream = canvas.captureStream(15)
    stopLive = () => {
      clearInterval(timer)
      for (const track of stream.getTracks()) track.stop()
    }
    element.srcObject = stream
    report('地图表面正在播放本地生成的实时视频流。')
    await play()
  }

  void play()
  return [
    {
      type: 'button',
      label: '播放原版视频',
      async run() {
        stopLive?.()
        stopLive = undefined
        element.srcObject = null
        if (sourceUrl) URL.revokeObjectURL(sourceUrl)
        sourceUrl = undefined
        element.src = referenceAsset('video.mp4')
        await play()
      },
    },
    { type: 'button', label: '播放实时样例', run: live },
    {
      type: 'button',
      label: '暂停 / 继续',
      run: async () => {
        if (element.paused) await play()
        else element.pause()
      },
    },
    {
      type: 'file',
      label: '本地视频',
      accept: 'video/*',
      async change(file) {
        stopLive?.()
        stopLive = undefined
        element.srcObject = null
        if (sourceUrl) URL.revokeObjectURL(sourceUrl)
        sourceUrl = URL.createObjectURL(file)
        element.src = sourceUrl
        report(file.name)
        await play()
      },
    },
  ]
}

export const effectDemos = {
  geometry,
  flowingLine,
  wall,
  ripple,
  water,
  weather,
  sweep,
  fire,
  frustum,
  background,
  video,
}

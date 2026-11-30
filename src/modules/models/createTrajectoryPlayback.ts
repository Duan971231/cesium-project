import {
  Cartesian3,
  Color,
  ConstantPositionProperty,
  ConstantProperty,
  Entity,
  JulianDate,
  Matrix4,
  Quaternion,
  SampledPositionProperty,
  SceneMode,
  Transforms,
  VelocityOrientationProperty,
  type Viewer,
} from 'cesium'

import { animateScene } from '@/modules/map/animateScene'
import { checkViewer } from '@/modules/map/attachDataSource'

export interface TrajectorySample {
  seconds: number
  position: Cartesian3
}

interface TrajectoryOptions {
  samples: readonly TrajectorySample[]
  modelUrl?: string
  modelScale?: number
  followHeight?: number
  onProgress?: (seconds: number, playing: boolean) => void
}

export function createTrajectoryPlayback(
  viewer: Viewer,
  { samples, modelUrl, modelScale = 1, followHeight = 450, onProgress }: TrajectoryOptions,
) {
  checkViewer(viewer)
  const start = samples[0]
  const end = samples.at(-1)
  if (!start || !end || samples.length < 2 || start.seconds !== 0) {
    throw new RangeError('轨迹需要至少两个采样点，且首个采样点的时间应为零。')
  }
  const { scene } = viewer
  const epoch = JulianDate.fromIso8601('2000-01-01T12:00:00Z')
  const sampled = new SampledPositionProperty()
  let previous = -1
  for (const sample of samples) {
    if (!Number.isFinite(sample.seconds) || sample.seconds <= previous) {
      throw new RangeError('轨迹采样时间必须严格递增。')
    }
    previous = sample.seconds
    sampled.addSample(
      JulianDate.addSeconds(epoch, sample.seconds, new JulianDate()),
      sample.position,
    )
  }

  const position = new ConstantPositionProperty(start.position)
  const orientation = new ConstantProperty()
  const velocity = new VelocityOrientationProperty(sampled)
  const route = viewer.entities.add({
    polyline: {
      positions: samples.map((sample) => sample.position),
      width: 3,
      material: Color.SKYBLUE.withAlpha(0.7),
    },
  })
  const entity = viewer.entities.add(
    new Entity({
      position,
      orientation,
      ...(modelUrl
        ? { model: { uri: modelUrl, scale: modelScale, minimumPixelSize: 28 } }
        : {
            point: {
              pixelSize: 13,
              color: Color.ORANGE,
              outlineColor: Color.WHITE,
              outlineWidth: 2,
            },
          }),
    }),
  )

  const time = new JulianDate()
  const currentPosition = new Cartesian3()
  const currentRotation = new Quaternion()
  const currentFrame = new Matrix4()
  const cameraPosition = new Cartesian3()
  const offset = new Cartesian3(0, 0, followHeight)
  const duration = end.seconds
  let playing = false
  let seconds = 0
  let speed = 1
  let follow = false
  let destroyed = false

  function render() {
    JulianDate.addSeconds(epoch, seconds, time)
    const value = sampled.getValue(time, currentPosition)
    if (value) {
      position.setValue(value)
      const rotation = velocity.getValue(time, currentRotation)
      if (rotation) orientation.setValue(rotation)
      if (follow && scene.mode === SceneMode.SCENE3D) {
        Transforms.eastNorthUpToFixedFrame(value, scene.ellipsoid, currentFrame)
        Matrix4.multiplyByPoint(currentFrame, offset, cameraPosition)
        scene.camera.setView({ destination: cameraPosition })
      }
    }
    scene.requestRender()
    onProgress?.(seconds, playing)
  }

  const animate = animateScene(scene, (delta) => {
    seconds = Math.min(duration, seconds + delta * speed)
    if (seconds === duration) {
      playing = false
      animate(false)
    }
    render()
  })
  render()

  return {
    duration,
    entity,
    play() {
      if (destroyed || viewer.isDestroyed()) return
      if (seconds >= duration) seconds = 0
      playing = true
      render()
      animate(true)
    },
    pause() {
      if (destroyed || viewer.isDestroyed()) return
      playing = false
      animate(false)
      render()
    },
    seek(value: number) {
      if (destroyed || viewer.isDestroyed() || !Number.isFinite(value)) return
      seconds = Math.max(0, Math.min(duration, value))
      render()
    },
    setSpeed(value: number) {
      if (Number.isFinite(value) && value > 0) speed = value
    },
    setFollow(enabled: boolean) {
      follow = enabled
      if (!destroyed && !viewer.isDestroyed()) render()
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      animate(false)
      if (viewer.isDestroyed()) return
      viewer.entities.remove(entity)
      viewer.entities.remove(route)
      scene.requestRender()
    },
  }
}

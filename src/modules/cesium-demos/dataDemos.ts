import {
  Cartesian2,
  Cartesian3,
  Cartographic,
  Cesium3DTileStyle,
  Color,
  ConstantProperty,
  HeadingPitchRange,
  HeadingPitchRoll,
  JulianDate,
  Math as CesiumMath,
  Rectangle,
  ScreenSpaceEventHandler,
  ScreenSpaceEventType,
  SingleTileImageryProvider,
  Transforms,
} from 'cesium'
import { ref } from 'vue'

import { addImageryOverlay } from '@/modules/map/addImageryOverlay'
import { animateScene } from '@/modules/map/animateScene'
import { createHexGrid } from '@/modules/map/createHexGrid'
import { createTerrainExaggeration } from '@/modules/map/createTerrainExaggeration'
import { createAnimatedBillboard } from '@/modules/media/createAnimatedBillboard'
import { decodeGifFrames } from '@/modules/media/decodeGifFrames'
import { addGltfModel } from '@/modules/models/addGltfModel'
import { addTileset } from '@/modules/models/addTileset'
import { createTilesetHeightShader } from '@/modules/models/createTilesetHeightShader'
import { createTrajectoryPlayback } from '@/modules/models/createTrajectoryPlayback'
import { readTilesetFeature } from '@/modules/models/readTilesetFeature'
import { addCzmlLayer } from '@/modules/vector/addCzmlLayer'
import { addGeoJsonLayer } from '@/modules/vector/addGeoJsonLayer'
import { createPointCluster } from '@/modules/vector/createPointCluster'

import { installSampleTerrain } from './createSampleTerrain'
import type { StartDemo } from './demoTypes'
import { locatePark, parkPosition, referenceAsset } from './sampleLocation'

const imagery: StartDemo = async ({ viewer, own, signal }) => {
  const picture = await SingleTileImageryProvider.fromUrl(referenceAsset('images/world_b.jpg'))
  signal.throwIfAborted()
  const overlay = addImageryOverlay(viewer.scene, picture)
  own(overlay)
  viewer.camera.setView({ destination: Rectangle.fromDegrees(35, -5, 160, 67) })
  const opacity = ref(1)
  const visible = ref(true)
  return [
    {
      type: 'range',
      label: '单张影像透明度',
      min: 0,
      max: 1,
      step: 0.05,
      value: () => opacity.value,
      change(value) {
        opacity.value = value
        overlay.setOpacity(value)
      },
    },
    {
      type: 'switch',
      label: '显示单张影像',
      value: () => visible.value,
      change(value) {
        visible.value = value
        overlay.setVisible(value)
      },
    },
    { type: 'button', label: '影像上移', run: () => overlay.move('up') },
    { type: 'button', label: '影像下移', run: () => overlay.move('down') },
  ]
}

const terrain: StartDemo = ({ viewer, own, report }) => {
  own(installSampleTerrain(viewer))
  const factor = ref(2)
  const terrain = createTerrainExaggeration(viewer.scene, factor.value)
  own(terrain)
  locatePark(viewer, 1800, { pitch: -28, height: 85 })
  report('使用程序生成的示例高程。')
  return [
    {
      type: 'range',
      label: '高程倍率',
      min: 0.5,
      max: 4,
      step: 0.1,
      value: () => factor.value,
      change(value) {
        factor.value = value
        terrain.update(value)
      },
    },
  ]
}

const hexGrid: StartDemo = ({ viewer, own }) => {
  const { camera, canvas, scene } = viewer
  const heights = [0, 1000, 5000, 10000, 15000, 50000, 150000, 450000, 1500000]
  const color = Color.fromCssColorString('#aaaaaa').withAlpha(0.45)
  let grid: ReturnType<typeof createHexGrid> | undefined
  let lastKey: string | undefined

  function update() {
    const center = camera.pickEllipsoid(
      new Cartesian2(canvas.clientWidth / 2, canvas.clientHeight / 2),
      scene.ellipsoid,
    )
    if (!center) return
    const position = Cartographic.fromCartesian(center, scene.ellipsoid)
    const height = camera.positionCartographic.height
    const nextLevel = heights.findIndex((threshold) => height < threshold)
    const level = nextLevel === -1 ? heights.length - 1 : Math.max(0, nextLevel - 1)
    const radius = 5 * 3 ** Math.max(0, level)
    const latitude = CesiumMath.toDegrees(position.latitude)
    const longitude = CesiumMath.toDegrees(position.longitude)
    const step = (5 * radius) / 111_320
    const longitudeStep = step / Math.max(0.2, Math.cos(position.latitude))
    const cellX = Math.round(longitude / longitudeStep)
    const cellY = Math.round(latitude / step)
    const key = `${level}:${cellX}:${cellY}`
    if (key === lastKey) return
    const centerOfGrid = Cartesian3.fromDegrees(
      cellX * longitudeStep,
      CesiumMath.clamp(cellY * step, -90, 90),
    )
    const next = createHexGrid(scene, centerOfGrid, radius, 13, color)
    grid?.destroy()
    grid = next
    lastKey = key
  }

  const stop = camera.moveEnd.addEventListener(update)
  own({
    destroy() {
      stop()
      grid?.destroy()
    },
  })
  camera.setView({ destination: Rectangle.fromDegrees(113, 24, 119, 29) })
  update()
  return []
}

const cluster: StartDemo = async ({ viewer, own, signal, report }) => {
  const features = Array.from({ length: 1000 }, () => ({
    type: 'Feature',
    properties: { value: Math.floor(Math.random() * 10_000_000) },
    geometry: { type: 'Point', coordinates: [110 + Math.random() * 7, 25 + Math.random() * 15] },
  }))
  const layer = await addGeoJsonLayer(viewer, {
    source: { type: 'FeatureCollection', features },
    markerSize: 15,
    markerColor: Color.SKYBLUE,
    clampToGround: true,
    signal,
  })
  own(layer)
  signal.throwIfAborted()
  for (const entity of layer.dataSource.entities.values) {
    if (entity.billboard)
      entity.billboard.image = new ConstantProperty(referenceAsset('marker6.png'))
  }
  const grouping = createPointCluster(viewer.scene, layer.dataSource.clustering, {
    pixelRange: 120,
    levels: [
      { count: 200, size: 36, color: Color.fromCssColorString('#e6a23ccc') },
      { count: 100, size: 34, color: Color.fromCssColorString('#f56c6ccc') },
      { count: 50, size: 32, color: Color.fromCssColorString('#67c23acc') },
      { count: 1, size: 30, color: Color.fromCssColorString('#1c86d1cc') },
    ],
  })
  own(grouping)
  const enabled = ref(true)
  viewer.camera.setView({ destination: Rectangle.fromDegrees(106, 24, 121, 41) })
  report('1,000 个点按数量分级着色，缩放地图可观察聚合。')
  return [
    {
      type: 'switch',
      label: '按屏幕距离聚合',
      value: () => enabled.value,
      change(value) {
        enabled.value = value
        grouping.setEnabled(value)
      },
    },
  ]
}

const czml: StartDemo = async ({ viewer, own, signal, report }) => {
  const clock = viewer.clock
  const tracked = viewer.clockTrackedDataSource
  const original = {
    clockStep: clock.clockStep,
    clockRange: clock.clockRange,
    startTime: JulianDate.clone(clock.startTime),
    stopTime: JulianDate.clone(clock.stopTime),
    currentTime: JulianDate.clone(clock.currentTime),
    multiplier: clock.multiplier,
    shouldAnimate: clock.shouldAnimate,
  }
  own({
    destroy() {
      if (!viewer.isDestroyed()) {
        viewer.clockTrackedDataSource = tracked
        Object.assign(clock, original)
        viewer.scene.requestRender()
      }
    },
  })
  const layer = await addCzmlLayer(viewer, referenceAsset('wx.czml'), { signal })
  own(layer)
  signal.throwIfAborted()
  viewer.clockTrackedDataSource = layer.dataSource
  clock.shouldAnimate = true
  const animate = animateScene(viewer.scene, () => {})
  animate(true)
  own({ destroy: () => animate(false) })
  viewer.camera.setView({ destination: Cartesian3.fromDegrees(105, 26, 20_000_000) })
  report(`已加载 ${layer.dataSource.entities.values.length} 条卫星轨道。`)
  const playing = ref(true)
  return [
    {
      type: 'switch',
      label: '播放轨道',
      value: () => playing.value,
      change(value) {
        playing.value = value
        clock.shouldAnimate = value
        animate(value)
        viewer.scene.requestRender()
      },
    },
  ]
}

const billboard: StartDemo = async ({ viewer, own, signal, report }) => {
  const response = await fetch(referenceAsset('tf.gif'), { signal })
  if (!response.ok) throw new Error('原版 GIF 资源加载失败。')
  const frames = await decodeGifFrames(await response.arrayBuffer(), signal)
  signal.throwIfAborted()
  const position = Cartesian3.fromDegrees(119.166493, 27.9060534)
  let current = createAnimatedBillboard(viewer.scene, position, frames)
  let request = 0
  own({ destroy: () => current.destroy() })
  viewer.camera.setView({ destination: Rectangle.fromDegrees(118.3, 27.25, 120.1, 28.75) })
  report('正在播放参考示例中的 GIF，可换成本地 GIF。')
  return [
    {
      type: 'file',
      label: '本地 GIF',
      accept: 'image/gif',
      async change(file) {
        const sequence = ++request
        if (file.size > 12_000_000) throw new Error('请选择不超过 12 MB 的 GIF。')
        const images = await decodeGifFrames(await file.arrayBuffer(), signal)
        if (sequence !== request || signal.aborted) return
        const layer = createAnimatedBillboard(viewer.scene, position, images)
        current.destroy()
        current = layer
        report(`${file.name} · ${images.length} 帧`)
      },
    },
  ]
}

const model: StartDemo = async ({ viewer, own, signal, report }) => {
  const position = parkPosition(0, 0, 6)
  const layer = await addGltfModel(viewer.scene, {
    url: referenceAsset('glb/car.glb'),
    position,
    scale: 4,
    minimumPixelSize: 40,
    signal,
  })
  own(layer)
  signal.throwIfAborted()
  locatePark(viewer, 75, { pitch: -35, height: 8 })
  const heading = ref(0)
  const scale = ref(4)
  const update = () =>
    layer.setTransform(
      Transforms.headingPitchRollToFixedFrame(
        position,
        new HeadingPitchRoll(CesiumMath.toRadians(heading.value), 0, 0),
      ),
      scale.value,
    )
  const handler = new ScreenSpaceEventHandler(viewer.canvas)
  own(handler)
  const pick: ScreenSpaceEventHandler.PositionedEventCallback = ({ position }) => {
    const picked = viewer.scene.pick(position) as
      { primitive?: unknown; detail?: { node?: { name: string } } } | undefined
    if (picked?.primitive === layer.primitive) report(picked.detail?.node?.name ?? '巡检车模型')
  }
  handler.setInputAction(pick, ScreenSpaceEventType.LEFT_CLICK)
  report('拖动滑块调整模型，点击车身查看节点。')
  return [
    {
      type: 'range',
      label: '朝向（°）',
      min: 0,
      max: 360,
      step: 1,
      value: () => heading.value,
      change(value) {
        heading.value = value
        update()
      },
    },
    {
      type: 'range',
      label: '模型比例',
      min: 1,
      max: 7,
      step: 0.1,
      value: () => scale.value,
      change(value) {
        scale.value = value
        update()
      },
    },
  ]
}

const tiles: StartDemo = async ({ viewer, own, signal, report }) => {
  const layer = await addTileset(viewer.scene, referenceAsset('tiles/tileset.json'), { signal })
  own(layer)
  signal.throwIfAborted()
  viewer.camera.viewBoundingSphere(
    layer.primitive.boundingSphere,
    new HeadingPitchRange(0, -0.75, 0),
  )
  const styleMode = ref('shader')
  const style = new Cesium3DTileStyle({ color: "color('#acb9c6')" })
  const shader = createTilesetHeightShader()
  let time = 0
  const animate = animateScene(viewer.scene, (delta) => {
    time += delta
    shader.setUniform('u_time', time)
  })
  own({
    destroy() {
      animate(false)
      layer.setShader(undefined)
      shader.destroy()
    },
  })
  layer.setShader(shader)
  animate(true)
  const handler = new ScreenSpaceEventHandler(viewer.canvas)
  own(handler)
  const pick: ScreenSpaceEventHandler.PositionedEventCallback = ({ position }) => {
    const info = readTilesetFeature(viewer.scene.pick(position), layer.primitive)
    if (info)
      report(
        Object.entries(info)
          .filter(([key]) => key !== 'batchId')
          .map(([key, value]) => `${key} ${String(value)}`)
          .join(' · '),
      )
  }
  handler.setInputAction(pick, ScreenSpaceEventType.LEFT_CLICK)
  report('已加载参考项目的建筑瓦片，点击建筑查看源数据携带的属性。')
  return [
    {
      type: 'select',
      label: '建筑样式',
      options: [
        { value: 'original', label: '原始材质' },
        { value: 'height', label: '浅色白模' },
        { value: 'shader', label: '动态渐变' },
      ],
      value: () => styleMode.value,
      change(value) {
        styleMode.value = value
        animate(value === 'shader')
        layer.setStyle(value === 'height' ? style : undefined)
        layer.setShader(value === 'shader' ? shader : undefined)
      },
    },
  ]
}

const trajectory: StartDemo = ({ viewer, own, report }) => {
  const elapsed = ref(0)
  const playing = ref(false)
  const follow = ref(false)
  const speed = ref(1)
  const path = [
    parkPosition(-0.0029, -0.001, 22),
    parkPosition(-0.0014, -0.0016, 22),
    parkPosition(0.0013, -0.0011, 22),
    parkPosition(0.0028, 0.0012, 22),
    parkPosition(0.0015, 0.0021, 22),
    parkPosition(-0.001, 0.0017, 22),
  ]
  const playback = createTrajectoryPlayback(viewer, {
    samples: path.map((position: Cartesian3, index) => ({ position, seconds: index * 6 })),
    modelUrl: referenceAsset('glb/car.glb'),
    modelScale: 5,
    onProgress(seconds, running) {
      elapsed.value = seconds
      playing.value = running
    },
  })
  own(playback)
  locatePark(viewer, 1100)
  report('巡检车回放。相机跟随在 3D 下启用。')
  return [
    {
      type: 'button',
      label: '播放 / 暂停',
      run() {
        if (playing.value) playback.pause()
        else playback.play()
      },
    },
    {
      type: 'range',
      label: '时间（秒）',
      min: 0,
      max: playback.duration,
      step: 0.1,
      value: () => elapsed.value,
      change: playback.seek,
    },
    {
      type: 'range',
      label: '倍速',
      min: 0.5,
      max: 4,
      step: 0.5,
      value: () => speed.value,
      change(value) {
        speed.value = value
        playback.setSpeed(value)
      },
    },
    {
      type: 'switch',
      label: '相机跟随',
      value: () => follow.value,
      change(value) {
        follow.value = value
        playback.setFollow(value)
      },
    },
  ]
}

export const dataDemos = {
  imagery,
  terrain,
  hexGrid,
  cluster,
  czml,
  billboard,
  model,
  tiles,
  trajectory,
}

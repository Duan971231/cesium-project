import {
  Appearance,
  BoundingSphere,
  Cartesian2,
  Cartesian3,
  Cartesian4,
  Color,
  ComponentDatatype,
  Geometry,
  GeometryAttribute,
  GeometryAttributes,
  GeometryInstance,
  Material,
  Primitive,
  type Scene,
  SceneMode,
} from 'cesium'

import spectrum from './spectrum.glsl?raw'
import type { defaults } from './useOcean'
import source from './waves.frag.glsl?raw'
import vertexShaderSource from './waves.vert.glsl?raw'

const R = 6378137,
  turn = 2 * Math.PI
const wrap = (x: number) => x - Math.floor(x)
const stretch = (x: number) => x * (0.42 + 0.58 * x * x)

// Concentrate vertices near the camera. Cesium projects the same ECEF mesh for Columbus View.
function grid(lon: number, lat: number, radius: number, cells: number) {
  const count = (cells + 1) ** 2
  const positions = new Float64Array(count * 3),
    st = new Float32Array(count * 2)
  const indices = new Uint16Array(cells * cells * 6)
  const point = new Cartesian3()
  let cursor = 0
  for (let j = 0; j <= cells; j++)
    for (let i = 0; i <= cells; i++) {
      const index = j * (cells + 1) + i,
        x = stretch((2 * i) / cells - 1),
        y = stretch((2 * j) / cells - 1)
      st[2 * index] = x
      st[2 * index + 1] = y
      Cartesian3.fromRadians(
        lon + (x * radius) / (R * Math.cos(lat)),
        lat + (y * radius) / R,
        0,
        undefined,
        point,
      )
      positions[index * 3] = point.x
      positions[index * 3 + 1] = point.y
      positions[index * 3 + 2] = point.z
      if (i < cells && j < cells) {
        const next = index + cells + 1
        indices[cursor++] = index
        indices[cursor++] = index + 1
        indices[cursor++] = next
        indices[cursor++] = next
        indices[cursor++] = index + 1
        indices[cursor++] = next + 1
      }
    }
  const attributes = new GeometryAttributes()
  attributes.position = new GeometryAttribute({
    componentDatatype: ComponentDatatype.DOUBLE,
    componentsPerAttribute: 3,
    values: positions,
  })
  attributes.st = new GeometryAttribute({
    componentDatatype: ComponentDatatype.FLOAT,
    componentsPerAttribute: 2,
    values: st,
  })
  const boundingSphere = BoundingSphere.fromVertices(positions)
  boundingSphere.radius += 32
  return new Geometry({ attributes, indices, boundingSphere })
}

function sampler() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw Error('无法读取水深和风场')
  return (image: HTMLImageElement | HTMLCanvasElement, x: number, y: number) => {
    ctx.drawImage(
      image,
      Math.floor(wrap(x) * image.width),
      Math.max(0, Math.min(image.height - 1, Math.floor(y * image.height))),
      1,
      1,
      0,
      0,
      1,
      1,
    )
    return ctx.getImageData(0, 0, 1, 1).data
  }
}

export function createWaves(
  scene: Scene,
  base: Material,
  options: () => typeof defaults,
  moving: () => boolean,
  status: (s: string) => void,
) {
  const sample = sampler(),
    b = base.uniforms
  const material = new Material({
    translucent: true,
    fabric: {
      type: 'ShanhaiWaveSurface',
      source,
      uniforms: {
        shoreTexture: Material.DefaultImageId,
        rippleTexture: Material.DefaultImageId,
        maskTransform: new Cartesian4(),
        texelMetres: 1,
        beachWidth: 1,
        textureOrigin: new Cartesian2(),
        travel: new Cartesian4(),
        rippleScale: 1,
        surface: new Cartesian4(),
        breaking: new Cartesian2(),
        waterTint: Color.WHITE,
      },
    },
  })
  const f = material.uniforms
  f.rippleTexture = b.oceanNormals
  // Primitive merges appearance uniforms into both shader stages in Cesium 1.144.
  const v = {
    waveEast: new Cartesian3(),
    waveNorth: new Cartesian3(),
    waveUp: new Cartesian3(),
    waveShape: new Cartesian4(),
    waveVariation: 0,
    waveMotion: new Cartesian4(),
    phaseOrigin: new Cartesian2(),
  }
  const appearance = Object.assign(
    new Appearance({
      material,
      translucent: true,
      vertexShaderSource: spectrum + '\n' + vertexShaderSource,
      fragmentShaderSource: 'void main(){out_FragColor=shadeWaves();}',
      renderState: { depthTest: { enabled: true } },
    }),
    { uniforms: v },
  )
  let primitive: Primitive | undefined,
    key = '',
    lastLon = 0,
    lastLat = 0,
    depth = 0,
    windX = 0,
    windY = 0,
    lastDetail: unknown,
    maskKey = '',
    maskImage: unknown,
    dry = false
  function release() {
    b.swellLook.w = 0
    if (primitive && !scene.isDestroyed()) scene.primitives.remove(primitive)
    primitive = undefined
    key = ''
  }
  function fallback(message: string) {
    release()
    status(message)
  }
  function update() {
    if (scene.mode === SceneMode.SCENE2D)
      return fallback('2D 使用动态水面，返回立体视图后自动恢复。')
    if (scene.mode === SceneMode.MORPHING) return fallback('正在切换视图…')
    // Retain one mesh for reuse, but skip picking, canvas reads and geometry builds in transit.
    if (moving()) {
      if (primitive) primitive.show = false
      b.swellLook.w = 0
      status('视角移动中，暂时显示动态水面。')
      return
    }
    const o = options(),
      camera = scene.camera,
      alt = Math.max(1, camera.positionCartographic.height)
    const cells = [80, 144, 224][o.grid] ?? 144
    const limit = Math.min(4500, (o.wavelength * cells) / 14)
    if (alt >= limit) return fallback('远景使用动态水面。降低相机高度或前往预览海域查看波浪。')
    if (!b.coastTexel) return fallback('等待精细岸线，暂时显示动态水面。')
    const center = camera.pickEllipsoid(
      new Cartesian2(scene.canvas.clientWidth / 2, scene.canvas.clientHeight * 0.64),
    )
    const focus = center
      ? scene.globe.ellipsoid.cartesianToCartographic(center)
      : camera.positionCartographic
    if (Math.abs(focus.latitude) > 1.55) return fallback('极区使用动态水面。')
    const radius = 2 ** Math.ceil(Math.log2(Math.max(112, alt * 3.8)))
    const step = radius / 4 / R,
      lat = Math.round(focus.latitude / step) * step
    const dx = step / Math.cos(lat),
      lon = Math.round(focus.longitude / dx) * dx
    const next = [lon, lat, radius, cells].join('/')
    const x = wrap(lon / turn + 0.5),
      y = lat / Math.PI + 0.5
    const bounds = b.coastBounds as Cartesian4
    const mx = wrap(x - bounds.x) * bounds.z,
      my = (y - bounds.y) * bounds.w
    if (mx >= 1 || my <= 0 || my >= 1) return fallback('正在等待当前海域的岸线。')
    // Avoid building a mesh when even its furthest corner cannot reach water.
    if (maskKey !== next || maskImage !== b.coastMap) {
      const packed = sample(b.coastMap, mx, 1 - my)
      const distance = ((packed[0]! * 256 + packed[1]! - 32768) / 16) * b.coastTexel
      dry = distance < -1.6 * radius
      maskKey = next
      maskImage = b.coastMap
    }
    if (dry) return fallback('当前位置为陆地，请移向水域或前往预览海域。')
    const detail = b.detailWeight ? b.oceanDetail : b.oceanWorld
    if (next !== key || lastDetail !== detail) {
      const wind = sample(b.oceanWind, x + 0.5 / 1440, (720 * (1 - y) + 0.5) / 721)
      windX = (wind[0]! - 128) / 2
      windY = (wind[1]! - 128) / 2
      const tx = wrap(x - b.patchOrigin.x) * 16,
        ty = (y - b.patchOrigin.y) * 8
      const pixel =
        b.detailWeight && tx < 1 && ty > 0 && ty < 1
          ? sample(detail, tx, 1 - ty)
          : sample(b.oceanWorld, x, 1 - y)
      depth = 11000 * (pixel[1]! / 255) ** 2
      lastDetail = detail
    }
    if (next !== key) {
      release()
      if (Math.abs(lat - lastLat) + Math.abs(lon - lastLon) < 0.03) {
        v.phaseOrigin.x += (lon - lastLon) * R * Math.cos(lat)
        v.phaseOrigin.y += (lat - lastLat) * R
      } else v.phaseOrigin = new Cartesian2()
      lastLat = lat
      lastLon = lon
      v.waveEast = new Cartesian3(-Math.sin(lon), Math.cos(lon), 0)
      v.waveUp = Cartesian3.normalize(Cartesian3.fromRadians(lon, lat), new Cartesian3())
      v.waveNorth = Cartesian3.cross(v.waveUp, v.waveEast, new Cartesian3())
      primitive = scene.primitives.add(
        new Primitive({
          geometryInstances: new GeometryInstance({
            geometry: grid(lon, lat, radius, cells),
            id: 'ocean-waves',
          }),
          appearance,
          asynchronous: false,
          compressVertices: false,
          allowPicking: false,
          vertexCacheOptimize: false,
        }),
      )
      key = next
    }
    const windSpeed = (Math.hypot(windX, windY) * o.windGain) / 100
    const angle = o.wind ? Math.atan2(windX, windY) : b.bearing
    const gain = o.wind ? Math.min(1.6, windSpeed / 9) : 1
    if (primitive) primitive.show = true
    const fade = Math.min(1, (limit - alt) / (limit * 0.45)) * b.motionDetail
    v.waveShape = new Cartesian4(
      (o.heightCm / 200) * gain,
      o.wavelength,
      o.steepness / 100,
      o.layers,
    )
    v.waveMotion = new Cartesian4(angle, b.oceanTime, radius, cells)
    // Continue the same wave train on the globe beyond the finite mesh.
    // Use geographic camera coordinates in both projected and spherical views.
    const cameraGeo = camera.positionCartographic
    const delta = cameraGeo.longitude - lon
    b.swellCenter = Cartesian3.fromRadians(lon, lat, 0, undefined, b.swellCenter)
    b.swellCamera = Cartesian3.fromElements(
      Math.atan2(Math.sin(delta), Math.cos(delta)) * R * Math.cos(lat),
      (cameraGeo.latitude - lat) * R,
      alt,
      b.swellCamera,
    )
    b.swellOrigin = v.phaseOrigin
    b.swellShape = v.waveShape
    v.waveVariation = Math.max(0, Math.min(1, o.variation / 100))
    b.swellVariation = v.waveVariation
    b.swellLook = Cartesian4.fromElements(
      angle,
      o.threshold / 100,
      o.whitecaps / 100,
      fade,
      b.swellLook,
    )
    if (f.shoreTexture !== b.coastMap) {
      f.shoreTexture = b.coastMap
      scene.requestRender()
    }
    f.maskTransform = new Cartesian4(
      mx,
      my,
      bounds.z / (turn * R * Math.cos(lat)),
      bounds.w / (Math.PI * R),
    )
    f.texelMetres = b.coastTexel
    f.beachWidth = b.shoreWidth
    f.textureOrigin = v.phaseOrigin
    f.travel = new Cartesian4(
      Math.sin(angle),
      Math.cos(angle),
      b.oceanTime * 1.4,
      fade * b.oceanOpacity * Math.min(1, gain),
    )
    f.rippleScale = (115 * o.size) / 100
    f.surface = new Cartesian4(b.strength * 0.24, b.fresnelGain, b.gloss, b.highlightGain)
    f.breaking = new Cartesian2(o.threshold / 100, o.whitecaps / 100)
    f.waterTint = Color.lerp(
      b.shallowTint,
      b.deepTint,
      Math.min(1, Math.sqrt(depth / b.depthRange)),
      new Color(),
    )
    status('近景波浪网格已启用，仅在水域显示。')
  }
  // In request-render mode, paused water must not keep picking or updating the grid.
  let failed = false
  const remove = scene.preRender.addEventListener(() => {
    if (failed) return
    try {
      update()
    } catch (error) {
      failed = true
      fallback('近景网格加载失败，已保留动态水面。重新开启三维水域可重试。')
      console.error('三维海浪网格更新失败', error)
    }
  })
  return () => {
    remove()
    release()
    if (!material.isDestroyed()) material.destroy()
    if (!scene.isDestroyed()) scene.requestRender()
  }
}

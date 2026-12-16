import {
  BlendingState,
  BoundingSphere,
  Cartesian3,
  ComponentDatatype,
  IndexDatatype,
  Matrix4,
  PixelDatatype,
  PixelFormat,
  PrimitiveType,
  TextureMagnificationFilter,
  TextureMinificationFilter,
  type Viewer,
} from 'cesium'

import { attachPrimitive } from '@/modules/map/attachPrimitive'
import { type Context, type FrameState, Gpu, type Resource } from '@/modules/wind/gpu/engine'

import { createFoam, type Foam } from './foam'
import { createPlayback } from './playback'
import type { Frame } from './solver'
import type { Grid } from './terrain'
import { createVolumeRenderer } from './volumeRenderer'
import fragmentShaderSource from './water.frag.glsl?raw'
import vertexShaderSource from './water.vert.glsl?raw'
import waterMaterial from './waterMaterial.glsl?raw'

export interface Style {
  mud: number
  wave: number
  foam: number
  mode: number
  range: number
  opacity: number
  threshold: number
  lift: number
}

// Keep the hydraulic grid unchanged. Subdivide only the rendered geometry.
export function createSurface(
  viewer: Viewer,
  grid: Grid,
  style: Style,
  verticalWall = false,
  previous?: { foam: Foam },
) {
  const { n, width, transform, positions } = grid
  const { scene } = viewer
  const context = (scene as unknown as { context: Context }).context
  const resources: Resource[] = []
  const eye = new Cartesian3()
  let destroyed = false
  function destroy() {
    destroyed = true
    for (const resource of resources.reverse()) if (!resource.isDestroyed()) resource.destroy()
  }
  try {
    const divisions = Math.min(6, Math.floor(512 / (n - 1)))
    const size = (n - 1) * divisions + 1
    const cells = new Float32Array(size * size * 2)
    const indices = new Uint32Array((size - 1) ** 2 * 6)
    let cursor = 0
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = y * size + x
        cells[i * 2] = x / divisions
        cells[i * 2 + 1] = y / divisions
        if (x + 1 === size || y + 1 === size) continue
        indices[cursor++] = i
        indices[cursor++] = i + 1
        indices[cursor++] = i + size
        indices[cursor++] = i + size
        indices[cursor++] = i + 1
        indices[cursor++] = i + size + 1
      }
    }
    const program = Gpu.ShaderProgram.fromCache({
      context,
      vertexShaderSource,
      fragmentShaderSource: waterMaterial + '\n' + fragmentShaderSource,
      attributeLocations: { a_cell: 0 },
    })
    resources.push(program)
    void program.allUniforms
    const vertices = Gpu.Buffer.createVertexBuffer({
      context,
      typedArray: cells,
      usage: Gpu.BufferUsage.STATIC_DRAW,
    })
    resources.push(vertices)
    const history = n * n * 4
    const fields = new Float32Array(2 * history)
    for (let i = 0; i < n * n; i++) fields[4 * i + 3] = positions[3 * i + 2]!
    const source = { width: n, height: n * 2, arrayBufferView: fields }
    const textureOptions = {
      context,
      width: n,
      height: n * 2,
      source,
      flipY: false,
      pixelFormat: PixelFormat.RGBA,
      pixelDatatype: PixelDatatype.FLOAT,
      sampler: new Gpu.Sampler({
        minificationFilter: TextureMinificationFilter.LINEAR,
        magnificationFilter: TextureMagnificationFilter.LINEAR,
      }),
    }
    const allocate = () => {
      const result = new Gpu.Texture(textureOptions) as InstanceType<typeof Gpu.Texture> & {
        copyFrom(options: { source: typeof source }): void
      }
      resources.push(result)
      return result
    }
    let texture = allocate()
    let older = texture
    const indexBuffer = Gpu.Buffer.createIndexBuffer({
      context,
      typedArray: indices,
      usage: Gpu.BufferUsage.STATIC_DRAW,
      indexDatatype: IndexDatatype.UNSIGNED_INT,
    })
    resources.push(indexBuffer)
    const componentDatatype = ComponentDatatype.FLOAT
    const array = new Gpu.VertexArray({
      context,
      indexBuffer,
      attributes: [
        { index: 0, vertexBuffer: vertices, componentDatatype, componentsPerAttribute: 2 },
      ],
    })
    resources.push(array)
    const clock = createPlayback()
    const foam = createFoam(n, width / n, previous?.foam, grid.radius)
    let inlet = 0
    let hasWall = false
    let ready = false
    let playing = false
    const bounds = new BoundingSphere(
      Matrix4.multiplyByPoint(
        transform,
        new Cartesian3(0, 0, (grid.low + grid.high) / 2),
        new Cartesian3(),
      ),
      width + grid.high - grid.low,
    )
    let volumeRenderer: ReturnType<typeof createVolumeRenderer> | undefined
    const uniforms = {
      u_field: () => texture,
      u_previous: () => older,
      u_blend: () => clock.blend,
      u_eye: () => eye,
      u_wave: () => style.wave,
      u_foam: () => style.foam,
      u_mode: () => style.mode,
      u_range: () => style.range,
      u_opacity: () => style.opacity,
      u_lift: () => style.lift,
      u_threshold: () => style.threshold,
      u_demo: () => Number(grid.demo),
      u_width: () => width,
      u_dx: () => width / n,
      u_vertexSpacing: () => width / (n * divisions),
      u_centerBed: () => grid.bed[(n * n - 1) / 2],
      u_mud: () => style.mud,
      u_halfExtent: () => (width * (n - 1)) / (2 * n),
      u_phase: () => clock.time,
      u_inlet: () => inlet,
      u_radius: () => grid.radius ?? width / n,
      u_hasWall: () => Number(hasWall),
    }
    const command = new Gpu.DrawCommand({
      modelMatrix: transform,
      boundingVolume: bounds,
      vertexArray: array,
      shaderProgram: program,
      primitiveType: PrimitiveType.TRIANGLES,
      pass: Gpu.Pass.TRANSLUCENT,
      uniformMap: uniforms,
      renderState: Gpu.RenderState.fromCache({
        depthTest: { enabled: true },
        depthMask: false,
        blending: BlendingState.ALPHA_BLEND,
      }),
    })
    const attachment = attachPrimitive(scene, {
      show: true,
      isDestroyed: () => destroyed,
      destroy,
      update(state: FrameState) {
        if (!this.show || !ready || !state.passes.render) return
        if (playing) clock.tick(performance.now())
        Matrix4.multiplyByPoint(grid.inverse, viewer.camera.positionWC, eye)
        state.commandList.push(
          volumeRenderer && style.mode === 4 ? volumeRenderer.command : command,
        )
      },
    })
    return {
      destroy: attachment.destroy,
      get animation() {
        return { foam: foam.state }
      },
      setVisible: attachment.setVisible,
      setPlaying(value: boolean) {
        playing = value
        if (!value) {
          clock.settle()
          if (!viewer.isDestroyed()) scene.requestRender()
        }
      },
      draw(frame: Frame, speed: number) {
        hasWall = !!frame.wall
        inlet = !hasWall && frame.feeding ? 1 : 0
        if (inlet && grid.ramp)
          inlet = Math.min(1, frame.time / grid.ramp, (grid.duration - frame.time) / grid.ramp)
        const point = !frame.volume && !hasWall
        if (!clock.push(frame.time, speed, performance.now(), playing && point && !frame.finished))
          return
        if (point && ready) {
          const next = older === texture ? allocate() : older
          older = texture
          texture = next
        }
        const data = frame.data
        const whitewater = foam.update(frame, inlet)
        for (let i = 0, j = 0; i < history; i += 4, j += 5) {
          fields[i] = data[j]!
          fields[i + 1] = data[j + 1]!
          fields[i + 2] = data[j + 2]!
          fields[history + i] = data[j + 3]!
          fields[history + i + 1] = data[j + 4]!
          if (!hasWall) fields[history + i + 2] = foam.state.damp[i / 4]!
          fields[history + i + 3] = whitewater[i / 4]!
        }
        if (frame.wall) {
          for (let k = 0; k < n; k++) {
            const i = verticalWall ? k * n + (n - 1) / 2 : (n * (n - 1)) / 2 + k
            fields[history + 4 * i + 2] = frame.wall[k]!
          }
        }
        texture.copyFrom({ source })
        if (frame.volume) {
          if (!volumeRenderer)
            volumeRenderer = createVolumeRenderer(
              context,
              resources,
              n,
              frame.volume,
              transform,
              bounds,
              uniforms,
            )
          else volumeRenderer.draw(frame.volume)
        }
        ready = true
        scene.requestRender()
      },
    }
  } catch (error) {
    destroy()
    throw error
  }
}

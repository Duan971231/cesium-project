import {
  BlendingState,
  type BoundingSphere,
  Cartesian3,
  ComponentDatatype,
  type Matrix4,
  PixelDatatype,
  PixelFormat,
  PrimitiveType,
  TextureMagnificationFilter,
  TextureMinificationFilter,
} from 'cesium'

import { type Context, Gpu, type Resource } from '@/modules/wind/gpu/engine'

import type { Volume } from './solver'
import fragmentShaderSource from './volume.frag.glsl?raw'
import vertexShaderSource from './volume.vert.glsl?raw'
import waterMaterial from './waterMaterial.glsl?raw'

type Uniforms = Record<string, () => unknown>

export function createVolumeRenderer(
  context: Context,
  resources: Resource[],
  n: number,
  volume: Volume,
  modelMatrix: Matrix4,
  boundingVolume: BoundingSphere,
  uniforms: Uniforms,
) {
  const { bottom, dz, layers } = volume
  const grid = new Cartesian3(bottom, dz, layers)
  const source = { width: n, height: n * layers, arrayBufferView: volume.voxels }
  const texture = new Gpu.Texture({
    context,
    width: n,
    height: n * layers,
    source,
    flipY: false,
    pixelFormat: PixelFormat.RGBA,
    pixelDatatype: PixelDatatype.FLOAT,
    sampler: new Gpu.Sampler({
      minificationFilter: TextureMinificationFilter.LINEAR,
      magnificationFilter: TextureMagnificationFilter.LINEAR,
    }),
  }) as InstanceType<typeof Gpu.Texture> & { copyFrom(options: { source: typeof source }): void }
  resources.push(texture)
  const program = Gpu.ShaderProgram.fromCache({
    context,
    vertexShaderSource,
    fragmentShaderSource:
      (context.textureFloatLinear ? '' : '#define MANUAL_FILTER\n') +
      waterMaterial +
      '\n' +
      fragmentShaderSource,
    attributeLocations: { a_box: 0 },
  })
  resources.push(program)
  void program.allUniforms
  // Outward winding. The fragment shader only marches back faces.
  const vertices = []
  for (const face of [
    [0, 2, 3, 1],
    [4, 5, 7, 6],
    [0, 1, 5, 4],
    [2, 6, 7, 3],
    [0, 4, 6, 2],
    [1, 3, 7, 5],
  ]) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const k = face[i]!
      vertices.push((k & 1) - 0.5, ((k >> 1) & 1) - 0.5, k >> 2)
    }
  }
  const vertexBuffer = Gpu.Buffer.createVertexBuffer({
    context,
    typedArray: new Float32Array(vertices),
    usage: Gpu.BufferUsage.STATIC_DRAW,
  })
  resources.push(vertexBuffer)
  const vertexArray = new Gpu.VertexArray({
    context,
    attributes: [
      {
        index: 0,
        vertexBuffer,
        componentDatatype: ComponentDatatype.FLOAT,
        componentsPerAttribute: 3,
      },
    ],
  })
  resources.push(vertexArray)
  const command = new Gpu.DrawCommand({
    modelMatrix,
    boundingVolume,
    vertexArray,
    shaderProgram: program,
    primitiveType: PrimitiveType.TRIANGLES,
    pass: Gpu.Pass.TRANSLUCENT,
    uniformMap: {
      ...uniforms,
      u_voxels: () => texture,
      u_grid: () => grid,
    },
    renderState: Gpu.RenderState.fromCache({
      depthTest: { enabled: false },
      depthMask: false,
      cull: { enabled: false },
      blending: BlendingState.ALPHA_BLEND,
    }),
  })
  return {
    command,
    draw(data: Volume) {
      source.arrayBufferView = data.voxels
      texture.copyFrom({ source })
    },
  }
}

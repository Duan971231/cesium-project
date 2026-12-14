import { BlendingState, ComponentDatatype, PrimitiveType, SkyBox } from 'cesium'

import { type Context, Gpu, type Program, type Resource } from '../../wind/gpu/engine'

import data from './hyg41.csv?raw'
import fragmentShaderSource from './stars.frag.glsl?raw'
import vertexShaderSource from './stars.vert.glsl?raw'

// HYG 4.1, David Nash / Astronexus, CC BY-SA 4.0. See README.md.
function parseCatalog() {
  const values: number[] = []
  for (const row of data.trim().split(/\r?\n/).slice(1)) {
    const [ra, dec, mag, ci] = row.split(',')
    const star = [Number(ra), Number(dec), Number(mag), ci ? Number(ci) : 0.45]
    if (!ra || !dec || !mag || !star.every(Number.isFinite)) continue
    if (+ra < 0 || +ra >= 24 || Math.abs(+dec) > 90 || +mag > 5.5) continue
    values.push(...star)
  }
  if (!values.length) throw new Error('没有有效的恒星数据')
  return new Float32Array(values)
}

const vertices = parseCatalog()

// Cesium 1.144 executes the command returned by SkyBox.update before the sun,
// moon and opaque geometry. No scene-depth writes and no camera translation.
export class CatalogSky extends SkyBox {
  private readonly program: Program
  private readonly array: Resource
  private readonly command: unknown

  constructor(context: Context) {
    super({})
    this.program = Gpu.ShaderProgram.fromCache({
      context,
      vertexShaderSource,
      fragmentShaderSource,
      attributeLocations: { a_star: 0 },
    })
    let buffer: Resource | undefined
    try {
      void this.program.allUniforms
      buffer = Gpu.Buffer.createVertexBuffer({
        context,
        typedArray: vertices,
        usage: Gpu.BufferUsage.STATIC_DRAW,
      })
      this.array = new Gpu.VertexArray({
        context,
        attributes: [
          {
            index: 0,
            vertexBuffer: buffer,
            componentDatatype: ComponentDatatype.FLOAT,
            componentsPerAttribute: 4,
          },
        ],
      })
      this.command = new Gpu.DrawCommand({
        owner: this,
        shaderProgram: this.program,
        vertexArray: this.array,
        primitiveType: PrimitiveType.POINTS,
        count: vertices.length / 4,
        renderState: Gpu.RenderState.fromCache({
          depthTest: { enabled: false },
          depthMask: false,
          blending: BlendingState.ADDITIVE_BLEND,
        }),
      })
    } catch (error) {
      buffer?.destroy()
      this.program.destroy()
      throw error
    }
  }

  override update() {
    return this.show ? this.command : undefined
  }

  override destroy() {
    this.array.destroy()
    this.program.destroy()
    super.destroy()
  }
}

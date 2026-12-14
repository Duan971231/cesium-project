import * as Cesium from 'cesium'
import { Cartesian3, Matrix3, Matrix4, type PostProcessStage, type Scene } from 'cesium'

// Cesium 1.144 keeps the stage framebuffer bound until the following draw.
// Copy it immediately, before the post-process cache reuses that attachment.
interface HistoryTexture {
  width: number
  height: number
  copyFromFramebuffer(): void
  destroy(): void
  isDestroyed(): boolean
}

interface RenderStage extends PostProcessStage {
  execute(context: unknown, ...args: unknown[]): void
  outputTexture?: { width: number; height: number }
}

const { Texture } = Cesium as unknown as {
  Texture: new (options: { context: unknown; width: number; height: number }) => HistoryTexture
}

export function createCloudHistory(scene: Scene, defaultTexture: unknown, angle: () => number) {
  const previous = new Matrix4()
  const reprojection = Matrix4.clone(Matrix4.IDENTITY)
  const rotation = new Matrix3()
  const transform = new Matrix4()
  const lastPosition = new Cartesian3()
  const lastDirection = new Cartesian3()
  let texture: HistoryTexture | undefined
  let previousAngle = 0
  let lastTime = 0
  let frames = 0
  let failed = false
  let valid = false

  function reset() {
    valid = false
    frames = 0
  }

  function release() {
    reset()
    if (texture && !texture.isDestroyed()) texture.destroy()
    texture = undefined
  }

  function attach(stage: PostProcessStage) {
    const target = stage as RenderStage
    const execute = target.execute.bind(target)
    target.execute = (context, ...args) => {
      const output = target.outputTexture
      if (failed || !output || !target.enabled || !target.ready) {
        reset()
        execute(context, ...args)
        return
      }
      const { width, height } = output
      const camera = scene.camera
      const now = performance.now()
      const wind = angle()
      const movement = Cartesian3.distance(lastPosition, camera.positionWC)
      const alignment = Cartesian3.dot(lastDirection, camera.directionWC)
      if (texture && (texture.width !== width || texture.height !== height)) release()
      if (now - lastTime > 500 || movement > 500 || alignment < 0.995) reset()
      if (valid) {
        // Transform camera-relative points in double precision before uploading to GLSL.
        Matrix3.fromRotationZ(previousAngle - wind, rotation)
        Matrix4.fromRotationTranslation(rotation, Cartesian3.ZERO, transform)
        Matrix4.multiplyByTranslation(transform, camera.positionWC, transform)
        Matrix4.multiply(previous, transform, reprojection)
      }
      execute(context, ...args)
      try {
        texture ??= new Texture({ context, width, height })
        texture.copyFromFramebuffer()
      } catch {
        failed = true
        release()
        return
      }
      Matrix4.multiply(camera.frustum.projectionMatrix, camera.viewMatrix, previous)
      Cartesian3.clone(camera.positionWC, lastPosition)
      Cartesian3.clone(camera.directionWC, lastDirection)
      previousAngle = wind
      lastTime = now
      valid = true
      frames++
      if (scene.requestRenderMode && frames < 16) scene.requestRender()
    }
  }

  return {
    attach,
    reset,
    release,
    jitter: () => (failed ? 0 : frames % 16),
    uniforms: {
      u_history: () => texture ?? defaultTexture,
      u_previousClip: reprojection,
      u_historyWeight: () => (valid ? Math.min(0.94, frames / (frames + 1)) : 0),
    },
  }
}

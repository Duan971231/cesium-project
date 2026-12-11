import { Cartesian2, Cartesian4, type Material, type Scene } from 'cesium'

// Snap to overlapping windows so small camera movements reuse the same distance field.
function windowFor(scene: Scene, lon: number, lat: number, span: number, quality: number) {
  const cos = Math.max(0.12, Math.cos(lat))
  let extent = span * 0.55
  for (const x of [0, scene.canvas.clientWidth - 1])
    for (const y of [0, scene.canvas.clientHeight - 1]) {
      const p = scene.camera.pickEllipsoid(new Cartesian2(x, y))
      if (!p) continue
      const c = scene.globe.ellipsoid.cartesianToCartographic(p)
      const delta = Math.atan2(Math.sin(c.longitude - lon), Math.cos(c.longitude - lon))
      extent = Math.max(
        extent,
        6378137 * Math.max(Math.abs(delta) * cos, Math.abs(c.latitude - lat)),
      )
    }
  const metres = Math.min(
    4194304,
    2048 * 2 ** Math.max(0, Math.ceil(Math.log2((extent * 3) / 2048))),
  )
  const height = metres / 111320
  const latitude = (Math.round((((lat * 180) / Math.PI) * 8) / height) * height) / 8
  const width = Math.min(90, height / Math.max(0.12, Math.cos((latitude * Math.PI) / 180)))
  const longitude = (Math.round((((lon * 180) / Math.PI) * 8) / width) * width) / 8
  return {
    west: longitude - width / 2,
    south: latitude - height / 2,
    width,
    height,
    size: [768, 1536, 2048][quality] ?? 1536,
  }
}
export function createCoast(
  scene: Scene,
  material: Material,
  refresh: () => void,
  warn: (message: string) => void,
  enqueue: (upload: () => void) => void,
) {
  const u = material.uniforms
  const recent = new Map<string, HTMLCanvasElement>()
  let worker: Worker | undefined,
    timer: number | undefined,
    id = 0,
    key = '',
    active = ''
  let removeUpload: (() => void) | undefined
  function cancel() {
    window.clearTimeout(timer)
    id++
  }
  function failure() {
    key = ''
    warn('精细岸线加载失败，已保留基础水域。移动地图可重试。')
  }
  function update(lon: number, lat: number, span: number, quality: number) {
    if (span > 700000) {
      if (key || active) {
        cancel()
        removeUpload?.()
        removeUpload = undefined
        key = active = ''
        u.coastTexel = 0
        worker?.terminate()
        worker = undefined
        refresh()
      }
      return
    }
    const area = windowFor(scene, lon, lat, span, quality)
    const next = JSON.stringify(area)
    if (next === key) return
    cancel()
    key = next
    if (next === active && !removeUpload) return
    const request = id
    function commit(canvas: HTMLCanvasElement) {
      if (request !== id) return
      recent.delete(next)
      recent.set(next, canvas)
      if (recent.size > 2) recent.delete(recent.keys().next().value!)
      removeUpload?.()
      u.coastMap = canvas
      // Keep the previous bounds until Cesium queues the new texture.
      removeUpload = scene.postRender.addEventListener(() => {
        removeUpload?.()
        removeUpload = undefined
        u.coastBounds = new Cartesian4(
          (area.west + 180) / 360,
          (area.south + 90) / 180,
          360 / area.width,
          180 / area.height,
        )
        u.coastTexel = (area.height * 111320) / area.size
        active = next
        warn('')
        refresh()
      })
    }
    const cached = recent.get(next)
    if (cached) {
      enqueue(() => commit(cached))
      return
    }
    timer = window.setTimeout(() => {
      try {
        worker ??= new Worker(new URL('./coast.worker.ts', import.meta.url), { type: 'module' })
        worker.onerror = () => {
          worker?.terminate()
          worker = undefined
          failure()
        }
        worker.onmessage = ({ data }) => {
          if (data.id !== request || request !== id) return
          if (data.error) {
            failure()
            return
          }
          enqueue(() => {
            if (request !== id) return
            const canvas = document.createElement('canvas')
            canvas.width = data.image.width
            canvas.height = data.image.height
            const ctx = canvas.getContext('2d')
            if (!ctx) {
              failure()
              return
            }
            ctx.putImageData(data.image, 0, 0)
            commit(canvas)
          })
        }
        worker.postMessage({
          ...area,
          id: request,
          root: new URL(import.meta.env.BASE_URL + 'demos/ocean/coast/', document.baseURI).href,
        })
      } catch {
        failure()
      }
    }, 120)
  }
  return {
    update,
    destroy() {
      cancel()
      removeUpload?.()
      worker?.terminate()
    },
  }
}

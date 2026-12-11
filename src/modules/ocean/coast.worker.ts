// South-origin 5° tiles contain gzip-compressed rings, quantized to 16 bits per axis.
type Request = {
  id: number
  root: string
  west: number
  south: number
  width: number
  height: number
  size: number
}
const cache = new Map<string, Uint16Array>()
let index: Set<string> | undefined
let current: AbortController | undefined
async function get(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal })
  if (!response.ok) throw Error(url)
  return response
}
async function tile(url: string, signal: AbortSignal) {
  const hit = cache.get(url)
  if (hit) return hit
  const body = (await get(url, signal)).body
  if (!body) throw Error(url)
  const bytes = await new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const rings = new Uint16Array(bytes)
  cache.set(url, rings)
  if (cache.size > 36) cache.delete(cache.keys().next().value!)
  return rings
}

// Seed fractional coverage at the edge, then propagate distances in both directions.
// The two bytes interpolate linearly on the GPU, including across the zero crossing.
let distances = new Float32Array(0)
let scratch = new Float32Array(0)
function distanceField(image: ImageData) {
  const n = image.width,
    p = image.data
  // A uniform window has exactly the same saturated distance at every pixel.
  const alpha = p[3]!
  if (alpha === 0 || alpha === 255) {
    let i = 7
    while (i < p.length && p[i] === alpha) i += 4
    if (i >= p.length) {
      const value = 32768 + (alpha ? -2047 : 2047) * 16
      return new ImageData(new Uint8ClampedArray([value >> 8, value & 255, 0, 255]), 1, 1)
    }
  }
  if (distances.length !== n * n) {
    distances = new Float32Array(n * n)
    scratch = new Float32Array(n * n)
  }
  const d = distances
  for (let i = 0; i < d.length; i++) {
    const a = p[4 * i + 3]!
    const boundary =
      (i % n > 0 && p[4 * i - 1] !== a) ||
      (i % n < n - 1 && p[4 * i + 7] !== a) ||
      (i >= n && p[4 * (i - n) + 3] !== a) ||
      (i < d.length - n && p[4 * (i + n) + 3] !== a)
    d[i] = boundary || (a > 0 && a < 255) ? Math.abs(a / 255 - 0.5) : 2047
  }
  for (const step of [1, -1]) {
    for (let k = 0; k < d.length; k++) {
      const i = step === 1 ? k : d.length - 1 - k,
        x = i % n,
        j = i - step * n
      let v = d[i]!
      if (x - step >= 0 && x - step < n) v = Math.min(v, d[i - step]! + 1)
      if (j >= 0 && j < d.length) {
        v = Math.min(v, d[j]! + 1)
        if (x > 0) v = Math.min(v, d[j - 1]! + Math.SQRT2)
        if (x < n - 1) v = Math.min(v, d[j + 1]! + Math.SQRT2)
      }
      d[i] = v
    }
  }
  // Smooth signed distances, not the land mask. This removes grid-aligned
  // steps on diagonal banks without widening the entire transition.
  for (let i = 0; i < d.length; i++) if (p[4 * i + 3]! >= 128) d[i] = -d[i]!
  const horizontal = scratch
  for (let i = 0; i < d.length; i++) {
    horizontal[i] =
      i % n === 0 || i % n === n - 1 ? d[i]! : (d[i - 1]! + 2 * d[i]! + d[i + 1]!) * 0.25
  }
  for (let i = 0; i < d.length; i++) {
    const distance =
      i < n || i >= d.length - n
        ? horizontal[i]!
        : (horizontal[i - n]! + 2 * horizontal[i]! + horizontal[i + n]!) * 0.25
    const value = 32768 + Math.round(distance * 16)
    p[4 * i] = value >> 8
    p[4 * i + 1] = value & 255
    p[4 * i + 2] = 0
    p[4 * i + 3] = 255
  }
  return image
}
async function render(r: Request, signal: AbortSignal) {
  index ??= new Set<string>(await (await get(r.root + 'index.json', signal)).json())
  const canvas = new OffscreenCanvas(r.size, r.size)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw Error('2D canvas unavailable')
  const jobs: Promise<void>[] = []
  const path = new Path2D()
  for (
    let y = Math.max(0, Math.floor((r.south + 90) / 5));
    y < Math.min(36, Math.ceil((r.south + r.height + 90) / 5));
    y++
  ) {
    for (let x = Math.floor((r.west + 180) / 5); x < Math.ceil((r.west + r.width + 180) / 5); x++) {
      const key = (((x % 72) + 72) % 72) + '-' + y
      if (!index.has(key)) continue
      jobs.push(
        tile(r.root + key + '.bin', signal).then((points) => {
          if (signal.aborted) return
          const left = ((x * 5 - 180 - r.west) * r.size) / r.width,
            top = ((r.south + r.height - y * 5 + 90) * r.size) / r.height
          const dx = r.size / (13107 * r.width),
            dy = r.size / (13107 * r.height)
          for (let i = 0; i < points.length;) {
            const count = points[i]! + 65536 * points[i + 1]!
            i += 2
            if (count < 3 || i + 2 * count > points.length) throw Error('Invalid shoreline ring')
            path.moveTo(left + points[i]! * dx, top - points[i + 1]! * dy)
            for (let k = 1; k < count; k++)
              path.lineTo(left + points[i + 2 * k]! * dx, top - points[i + 2 * k + 1]! * dy)
            path.closePath()
            i += 2 * count
          }
        }),
      )
    }
  }
  await Promise.all(jobs)
  if (signal.aborted) return
  // A single fill cancels coincident tile edges and preserves nested lakes and islands.
  ctx.fill(path, 'evenodd')
  const image = distanceField(ctx.getImageData(0, 0, r.size, r.size))
  self.postMessage({ id: r.id, image }, { transfer: [image.data.buffer] })
}
self.onmessage = ({ data }: MessageEvent<Request>) => {
  current?.abort()
  const controller = new AbortController()
  current = controller
  void render(data, controller.signal).catch(() => {
    if (!controller.signal.aborted) self.postMessage({ id: data.id, error: true })
  })
}
export {}

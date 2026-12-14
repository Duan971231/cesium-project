import { WindField } from '../wind/WindField'

export type WindSource = 'ocean' | 'gfs'

// Match the ocean atlas convention: north at the top, first longitude -180,
// east and north velocities encoded as half-metres per second around 128.
export async function loadCloudWind(source: WindSource, signal: AbortSignal) {
  const path = source === 'ocean' ? 'demos/ocean/atlas/wind.png' : 'wind/gfs-10m.json'
  const response = await fetch(import.meta.env.BASE_URL + path, { signal })
  if (!response.ok) throw new Error('无法加载云层风场。')
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('无法创建云层风场纹理。')
  if (source === 'ocean') {
    const bitmap = await createImageBitmap(await response.blob())
    try {
      if (bitmap.width !== 1440 || bitmap.height !== 721) throw new Error('海洋风场尺寸不匹配。')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      ctx.drawImage(bitmap, 0, 0)
    } finally {
      bitmap.close()
    }
  } else {
    const field = new WindField(await response.json())
    const { nx, ny, lo1, dx, la1, dy } = field.header
    if (la1 !== 90 || (ny - 1) * dy !== 180) throw new Error('云层需要全球经纬度风场。')
    const data = field.createTextureData()
    canvas.width = nx
    canvas.height = ny
    const image = ctx.createImageData(nx, ny)
    const shift = Math.round((180 - lo1) / dx)
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const src = (y * nx + ((x + shift + nx) % nx)) * 4
        const dst = (y * nx + x) * 4
        image.data[dst] = 128 + data[src]! * 2
        image.data[dst + 1] = 128 + data[src + 1]! * 2
        image.data[dst + 3] = 255
      }
    }
    ctx.putImageData(image, 0, 0)
  }
  return canvas
}

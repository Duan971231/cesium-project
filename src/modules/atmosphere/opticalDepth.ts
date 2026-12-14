// Integrate density in km. The shader applies spectral coefficients so haze
// and density can change without rebuilding the table.
let table: HTMLCanvasElement | undefined
export function opticalDepthTable() {
  if (table) return table
  const canvas = document.createElement('canvas')
  const w = (canvas.width = 192)
  const h = (canvas.height = 80)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('无法生成大气光学厚度表。')
  const pixels = context.createImageData(w, h)
  const radius = 6378.137
  for (let y = 0; y < h; y++) {
    const r = radius + 100 * (y / (h - 1)) ** 2
    const horizon = -Math.sqrt(Math.max(0, 1 - (radius / r) ** 2))
    for (let x = 0; x < w; x++) {
      const mu = horizon + (1 - horizon) * (x / (w - 1)) ** 2
      const b = r * mu
      const length = Math.sqrt(b * b + (radius + 100) ** 2 - r * r) - b
      let air = 0
      let haze = 0
      let ozone = 0
      for (let i = 0; i < 64; i++) {
        const t = length * ((i + 0.5) / 64) ** 2
        const ds = (length * (2 * i + 1)) / 4096
        const height = Math.max(0, Math.sqrt(r * r + t * (t + 2 * b)) - radius)
        air += Math.exp(-height / 8) * ds
        haze += Math.exp(-height / 1.2) * ds
        ozone += Math.max(0, 1 - Math.abs(height - 25) / 15) * ds
      }
      const offset = 4 * ((h - 1 - y) * w + x)
      pixels.data[offset] = (255 * Math.log1p(air)) / 7
      pixels.data[offset + 1] = (255 * Math.log1p(haze)) / 7
      pixels.data[offset + 2] = (255 * Math.log1p(ozone)) / 7
      pixels.data[offset + 3] = 255
    }
  }
  context.putImageData(pixels, 0, 0)
  table = canvas
  return table
}

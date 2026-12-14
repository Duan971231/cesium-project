// Cloud lighting only. Cesium continues to own the sky and terrain atmosphere.
let cached: HTMLCanvasElement | undefined

export function atmosphereTable() {
  if (cached) return cached
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('无法生成大气透射率表。')
  const image = ctx.createImageData(canvas.width, canvas.height)
  const earth = 6371
  const rayleigh = [0.0058, 0.0135, 0.0331]
  for (let y = 0; y < canvas.height; y++) {
    const r = earth + (y * 24) / (canvas.height - 1)
    for (let x = 0; x < canvas.width; x++) {
      const mu = (1.1 * x) / (canvas.width - 1) - 0.1
      const tangent = r * r * (1 - mu * mu)
      const length = Math.sqrt((earth + 80) ** 2 - tangent) - r * mu
      let air = 0
      let aerosol = 0
      for (let i = 0; i < 64; i++) {
        const distance = length * ((i + 0.5) / 64) ** 2
        const ds = (length * (2 * i + 1)) / 4096
        const altitude = Math.sqrt(tangent + (r * mu + distance) ** 2) - earth
        air += ds * Math.exp(-altitude / 8)
        aerosol += ds * Math.exp(-altitude / 1.2)
      }
      const index = ((canvas.height - y - 1) * canvas.width + x) * 4
      for (let c = 0; c < 3; c++) {
        const blocked = mu < 0 && tangent < earth * earth
        image.data[index + c] = blocked ? 0 : 255 * Math.exp(-rayleigh[c]! * air - 0.0044 * aerosol)
      }
      image.data[index + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  cached = canvas
  return canvas
}

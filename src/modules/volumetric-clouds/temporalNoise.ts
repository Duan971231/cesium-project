// Rank samples by the largest remaining void. Penalize nearby samples only
// in the same spatial slice or along the same pixel's time axis.
let cached: HTMLCanvasElement | undefined

export function temporalNoise() {
  if (cached) return cached
  const canvas = document.createElement('canvas')
  canvas.width = 16
  canvas.height = 256
  const context = canvas.getContext('2d')
  if (!context) throw new Error('无法创建云层时空噪声。')
  const image = context.createImageData(16, 256)
  const energy = new Float32Array(4096)
  const index = (x: number, y: number, t: number) => ((t & 15) << 8) | ((y & 15) << 4) | (x & 15)
  for (let i = 0; i < energy.length; i++) energy[i] = (Math.sin(i * 731) + 1) * 0.0001
  for (let rank = 0; rank < energy.length; rank++) {
    let best = 0
    for (let i = 1; i < energy.length; i++) if (energy[i]! < energy[best]!) best = i
    energy[best] = Infinity
    const x = best & 15
    const y = (best >> 4) & 15
    const t = best >> 8
    image.data[4 * best] = rank >> 4
    image.data[4 * best + 3] = 255
    for (let a = -4; a <= 4; a++) {
      const time = index(x, y, t + a)
      energy[time] = energy[time]! + Math.exp((-a * a) / 3)
      for (let b = -4; b <= 4; b++) {
        const pixel = index(x + a, y + b, t)
        energy[pixel] = energy[pixel]! + Math.exp(-(a * a + b * b) / 3)
      }
    }
  }
  context.putImageData(image, 0, 0)
  cached = canvas
  return canvas
}

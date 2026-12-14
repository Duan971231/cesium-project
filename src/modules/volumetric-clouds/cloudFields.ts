// Periodic 3D fields packed into separate channels of one slice atlas.
export const fieldSize = 64

function lattice(period: number, seed: number) {
  const points = new Float32Array(period ** 3 * 3)
  for (let i = 0; i < points.length; i++) {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    points[i] = (seed >>> 0) / 4294967296
  }
  const index = (x: number, y: number, z: number) =>
    3 *
    ((((z + period) % period) * period + ((y + period) % period)) * period +
      ((x + period) % period))
  return { points, index }
}

function fade(t: number) {
  return t * t * t * (t * (t * 6 - 15) + 10)
}

function perlin(period: number, seed: number) {
  const { points, index } = lattice(period, seed)
  for (let i = 0; i < points.length; i += 3) {
    const angle = points[i]! * Math.PI * 2
    const z = points[i + 1]! * 2 - 1
    const radius = Math.sqrt(1 - z * z)
    points[i] = radius * Math.cos(angle)
    points[i + 1] = radius * Math.sin(angle)
    points[i + 2] = z
  }
  return (x: number, y: number, z: number) => {
    const scale = period / fieldSize
    x *= scale
    y *= scale
    z *= scale
    const ix = Math.floor(x)
    const iy = Math.floor(y)
    const iz = Math.floor(z)
    const u = fade(x - ix)
    const v = fade(y - iy)
    const w = fade(z - iz)
    let value = 0
    for (let corner = 0; corner < 8; corner++) {
      const a = corner & 1
      const b = (corner >> 1) & 1
      const c = corner >> 2
      const i = index(ix + a, iy + b, iz + c)
      const projection =
        (x - ix - a) * points[i]! + (y - iy - b) * points[i + 1]! + (z - iz - c) * points[i + 2]!
      value += projection * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w)
    }
    return value
  }
}

function worley(period: number, seed: number) {
  const { points, index } = lattice(period, seed)
  return (x: number, y: number, z: number) => {
    const scale = period / fieldSize
    x *= scale
    y *= scale
    z *= scale
    let nearest = 1
    const ix = Math.floor(x)
    const iy = Math.floor(y)
    const iz = Math.floor(z)
    for (let k = iz - 1; k <= iz + 1; k++) {
      for (let j = iy - 1; j <= iy + 1; j++) {
        for (let i = ix - 1; i <= ix + 1; i++) {
          const offset = index(i, j, k)
          const dx = x - i - points[offset]!
          const dy = y - j - points[offset + 1]!
          const dz = z - k - points[offset + 2]!
          nearest = Math.min(nearest, dx * dx + dy * dy + dz * dz)
        }
      }
    }
    return 1 - Math.sqrt(nearest)
  }
}

export function createCloudFields() {
  const shape = perlin(5, 297590141)
  const weather = perlin(4, 924061117)
  const cells = worley(8, 156256417)
  const fine = worley(16, 98764351)
  return (data: Uint8ClampedArray, i: number, x: number, y: number, z: number) => {
    const billows = cells(x, y, z)
    const detail = fine(x, y, z)
    data[i] = 255 * (0.29 + shape(x, y, z) * 0.62 + billows * 0.36 + detail * 0.09)
    data[i + 1] = 255 * (billows * 0.68 + detail * 0.32)
    data[i + 2] = 255 * (0.5 + weather(x, y, z) * 0.85 + weather(x * 2, y * 2, z * 2) * 0.35)
  }
}

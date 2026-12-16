export interface Dam {
  upstream: 'north' | 'south' | 'east' | 'west'
  head: number
  gap: number
  delay: number
  opening: number
}

export function reservoir(base: Float64Array, n: number, width: number, dam: Dam) {
  const { upstream, head, gap, delay, opening } = dam
  const dx = width / n
  const mid = (n - 1) / 2
  const center = (n * n - 1) / 2
  const stride = { north: n, south: -n, east: 1, west: -1 }[upstream]
  if (
    !stride ||
    !(
      head > 0 &&
      head <= 500 &&
      gap >= dx &&
      gap <= width &&
      delay >= 0 &&
      opening >= 0 &&
      Number.isFinite(delay + opening)
    )
  )
    throw Error('库水深须为正，溃口宽度需在一个网格至区域边长之间')
  const across = Math.abs(stride) === n ? 1 : n
  const level = base[center]! + head
  const crest = level + Math.max(dx, head * 0.16)
  const bed = base.slice()
  const pool = new Float64Array(n * n)
  const damLine = new Float32Array(n)
  const downstream = (i: number) =>
    stride === n
      ? Math.floor(i / n) < mid
      : stride === -n
        ? Math.floor(i / n) > mid
        : stride === 1
          ? i % n < mid
          : i % n > mid
  function update(time: number) {
    const ratio = time < delay ? 0 : opening === 0 ? 1 : Math.min(1, (time - delay) / opening)
    for (let j = -mid; j <= mid; j++) {
      const i = center + j * across
      const z = base[i]!
      const fraction = Math.abs(j) * dx <= gap / 2 ? ratio : 0
      bed[i] = z + Math.max(0, crest - z) * (1 - fraction)
      damLine[mid + j] = bed[i]! - z
    }
    return ratio
  }
  // Build the connected impoundment behind the intact crest. No filling
  // isolated depressions, and no leakage through the upstream model limits.
  update(-1)
  const seed = center + stride
  if (bed[seed]! >= level) throw Error('坝址上游高于库水位，请调整上游方向、坝址或蓄水深度')
  const queue = [seed]
  pool[seed] = level - bed[seed]!
  for (let p = 0; p < queue.length; p++) {
    const i = queue[p]!
    for (const j of [i - 1, i + 1, i - n, i + n]) {
      if (j < 0 || j >= n * n || Math.abs((i % n) - (j % n)) > 1 || pool[j] || bed[j]! >= level)
        continue
      pool[j] = level - bed[j]!
      queue.push(j)
    }
  }
  return { bed, pool, damLine, downstream, update, level, crest, across }
}

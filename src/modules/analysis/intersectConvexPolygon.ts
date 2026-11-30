export type Coordinate2D = readonly [x: number, y: number]

const cross = (origin: Coordinate2D, a: Coordinate2D, b: Coordinate2D) =>
  (a[0] - origin[0]) * (b[1] - origin[1]) - (a[1] - origin[1]) * (b[0] - origin[0])

function signedArea(ring: readonly Coordinate2D[]) {
  return (
    ring.reduce(
      (area, point, index) => area + cross(ring[0]!, point, ring[(index + 1) % ring.length]!),
      0,
    ) / 2
  )
}

function openRing(ring: readonly Coordinate2D[]) {
  const first = ring[0]
  const last = ring.at(-1)
  return first && last && first[0] === last[0] && first[1] === last[1] ? ring.slice(0, -1) : ring
}

function convexDirection(ring: readonly Coordinate2D[]) {
  const direction = Math.sign(signedArea(ring))
  if (
    ring.some(
      (point, index) =>
        cross(point, ring[(index + 1) % ring.length]!, ring[(index + 2) % ring.length]!) *
          direction <
        0,
    )
  ) {
    throw new RangeError('叠加区域必须是凸多边形。')
  }
  return direction
}

export function intersectConvexPolygon(
  subject: readonly Coordinate2D[],
  clip: readonly Coordinate2D[],
) {
  const subjectRing = openRing(subject)
  const clipRing = openRing(clip)
  if (subjectRing.length < 3 || clipRing.length < 3) return []
  const direction = convexDirection(clipRing)
  if (!direction || !convexDirection(subjectRing)) return []

  let result = [...subjectRing]
  for (let index = 0; index < clipRing.length && result.length; index++) {
    const start = clipRing[index]!
    const end = clipRing[(index + 1) % clipRing.length]!
    const input = result
    result = []
    let previous = input.at(-1)!
    let previousSide = cross(start, end, previous) * direction
    for (const point of input) {
      const side = cross(start, end, point) * direction
      if (side >= 0 !== previousSide >= 0 && side !== 0 && previousSide !== 0) {
        const t = previousSide / (previousSide - side)
        result.push([
          previous[0] + (point[0] - previous[0]) * t,
          previous[1] + (point[1] - previous[1]) * t,
        ])
      }
      if (side >= 0) result.push(point)
      previous = point
      previousSide = side
    }
  }
  return result.length >= 3 && signedArea(result) !== 0 ? result : []
}

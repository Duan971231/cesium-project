import type { Scenario } from './solver'

// Local x,y are fractions of the domain width, measured from its centre.
export function demoHeight(
  x: number,
  y: number,
  { landscape, cfd, width, grow, n }: Scenario,
  initialSpacing = width / n,
) {
  // Keep the same valley, channel and obstacle locations when adding a ring.
  if (grow) {
    x *= width / (initialSpacing * 65)
    y *= width / (initialSpacing * 65)
    width = initialSpacing * 65
    const across = x - 0.065 * Math.sin(y * 9)
    if (landscape === 'valley') {
      const banks = 0.085 * (1 - Math.exp(-12 * across ** 2))
      const shoal = 0.021 * Math.exp(-((across - 0.025) ** 2 + (y + 0.16) ** 2) / 0.0015)
      return 230 + width * (0.15 + 0.052 * y + banks + shoal)
    }
  }
  if (landscape === 'tank') return 5
  if (landscape === 'steps')
    return 5 + width * (0.028 * (y > -0.14 ? 2 : y > -0.3 ? 1 : 0) + 0.42 * Math.min(1, x * x))
  if (landscape === 'blocks') {
    const block =
      y < -0.06 &&
      Math.abs(x * 6 - Math.round(x * 6)) < 0.28 &&
      Math.abs(y * 6 - Math.round(y * 6)) < 0.28
    return (grow ? 340 : 5) + width * ((grow ? 0.195 : 0.045) + 0.08 * y + (block ? 0.09 : 0))
  }
  const offset = x - 0.08 * Math.sin(12 * y)
  if (cfd)
    return (
      5 +
      width *
        (0.05 +
          0.085 * y +
          0.52 * offset ** 2 +
          0.043 * Math.exp(-(offset ** 2 + (y + 0.21) ** 2) / 0.002))
    )
  return (
    5 +
    width *
      (0.02 +
        0.032 * y +
        0.16 * offset ** 2 +
        0.0038 * Math.exp(-((y + 0.21) ** 2) / 0.001) +
        0.009 * Math.exp(-(offset ** 2 + (y + 0.12) ** 2) / 0.0009))
  )
}

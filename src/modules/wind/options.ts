export const defaultDensity = 16384
export const particleCounts = [4096, 10000, defaultDensity, 32768, 65536, 100000]
export const trailLengths = [4, 8, 12, 16, 24, 32]

export const palettes = {
  气象彩虹: ['#388bff', '#33e1fc', '#63ed98', '#ffea70', '#ff654b', '#c267ff'],
  Windy: ['#394e99', '#259699', '#70c594', '#e6d060', '#ec763f', '#c34287'],
  冰蓝: ['#2859b8', '#298cdc', '#42bbfa', '#68dcff', '#b0efff', '#ffffff'],
  暖色: ['#fff7af', '#ffdf60', '#ffa739', '#ff7738', '#ff4535', '#cb1746'],
  极光: ['#36d6ff', '#27f3da', '#80ffa3', '#9bcaff', '#ad83ff', '#eb60ff'],
  纯白: Array<string>(6).fill('#ffffff'),
}

export function defaultOptions(maxSpeed: number) {
  return {
    density: defaultDensity,
    history: 16,
    speed: 1,
    playing: true,
    height: 1000,
    width: 1.5,
    opacity: 85,
    dropRate: 0.003,
    dropRateBump: 0.001,
    palette: '气象彩虹' as keyof typeof palettes | '自定义',
    custom: [...palettes.气象彩虹],
    domain: [0, maxSpeed] as [number, number],
    displayRange: [0, maxSpeed] as [number, number],
  }
}

export type WindOptions = ReturnType<typeof defaultOptions>

export function paletteColors(options: WindOptions) {
  return options.palette === '自定义' ? options.custom : palettes[options.palette]
}

export function mixColor(from: string, to: string, progress: number) {
  const start = parseInt(from.slice(1), 16)
  const end = parseInt(to.slice(1), 16)
  let color = 0
  for (const shift of [16, 8, 0]) {
    const a = (start >> shift) & 255
    const b = (end >> shift) & 255
    color |= Math.round(a + (b - a) * progress) << shift
  }
  return '#' + color.toString(16).padStart(6, '0')
}

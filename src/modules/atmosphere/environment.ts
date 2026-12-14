import { cloudWeatherPresets } from '../volumetric-clouds/options'

export const environments = [
  {
    label: '晴朗',
    air: { haze: 0.55, aerial: 0.5, exposure: 1 },
    clouds: cloudWeatherPresets[0].values,
    ocean: { reflection: 80, strength: 35, heightCm: 85 },
  },
  {
    label: '多云',
    air: { haze: 1.25, aerial: 0.7, exposure: 0.95 },
    clouds: cloudWeatherPresets[1].values,
    ocean: { reflection: 60, strength: 65, heightCm: 220 },
  },
  {
    label: '阴天',
    air: { haze: 2, aerial: 0.9, exposure: 0.8 },
    clouds: cloudWeatherPresets[2].values,
    ocean: { reflection: 35, strength: 95, heightCm: 360 },
  },
] as const

export type Environment = (typeof environments)[number]

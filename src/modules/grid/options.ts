export const MAX_GRID_LAYERS = 8
export const MERCATOR_LATITUDE_LIMIT = 85.051129
export const MIN_GRID_STEP_KM = 0.1
export const MAX_GRID_STEP_KM = 10_000
export const HEX_GRID_SCALE = 3
export type GridShape = 'square' | 'hexagon'

export interface GridLayerOptions {
  minZoomKm: number
  maxZoomKm: number
  opacity: number
  west: number
  south: number
  east: number
  north: number
}

export interface SquareGridLayerOptions extends GridLayerOptions {
  stepKm: number
}

interface GridStyleOptions {
  color: string
  lineWidth: number
}

export interface SquareGridOptions extends GridStyleOptions {
  shape: 'square'
  layers: SquareGridLayerOptions[]
}

export interface HexGridOptions extends GridStyleOptions {
  shape: 'hexagon'
  coarsestSideKm: number
  layers: GridLayerOptions[]
}

export type GridOptions = SquareGridOptions | HexGridOptions

function createGridLayerOptions(minZoomKm: number, maxZoomKm: number): GridLayerOptions {
  return {
    minZoomKm,
    maxZoomKm,
    opacity: 40,
    west: -180,
    south: -MERCATOR_LATITUDE_LIMIT,
    east: 180,
    north: MERCATOR_LATITUDE_LIMIT,
  }
}

export function createSquareGridLayer(
  stepKm: number,
  minZoomKm: number,
  maxZoomKm: number,
): SquareGridLayerOptions {
  return { stepKm, ...createGridLayerOptions(minZoomKm, maxZoomKm) }
}

export function createHexGridLayers(coarsestSideKm: number, count: number): GridLayerOptions[] {
  return Array.from({ length: count }, (_, index) => {
    const sideKm = coarsestSideKm / HEX_GRID_SCALE ** index
    const minZoomKm = index === count - 1 ? 0 : sideKm * 4
    const maxZoomKm = index === 0 ? 0 : sideKm * 18
    return createGridLayerOptions(minZoomKm, maxZoomKm)
  })
}

export function defaultSquareGridOptions(): SquareGridOptions {
  return {
    shape: 'square',
    color: '#b8c5d2',
    lineWidth: 1.25,
    layers: [
      createSquareGridLayer(1000, 4500, 0),
      createSquareGridLayer(100, 450, 6000),
      createSquareGridLayer(10, 70, 750),
      createSquareGridLayer(2, 0, 100),
    ],
  }
}

export function defaultHexGridOptions(): HexGridOptions {
  const coarsestSideKm = 729
  return {
    shape: 'hexagon',
    color: '#b8c5d2',
    lineWidth: 1.25,
    coarsestSideKm,
    layers: createHexGridLayers(coarsestSideKm, 6),
  }
}

export function getGridStepKm(options: GridOptions, index: number): number {
  return options.shape === 'hexagon'
    ? options.coarsestSideKm / HEX_GRID_SCALE ** index
    : (options.layers[index]?.stepKm ?? 0)
}

export function minimumHexSideKm(count: number): number {
  return Number((MIN_GRID_STEP_KM * HEX_GRID_SCALE ** (count - 1)).toFixed(1))
}

function inRange(value: number, min: number, max: number) {
  return Number.isFinite(value) && value >= min && value <= max
}

export function validateGridOptions(options: GridOptions): string {
  if (!/^#[\da-f]{6}$/i.test(options.color) || !inRange(options.lineWidth, 0.5, 5)) {
    return '网格颜色或线宽无效。'
  }
  if (!inRange(options.layers.length, 1, MAX_GRID_LAYERS)) return '网格需要保留 1–8 层。'
  if (options.shape === 'hexagon') {
    const minimum = minimumHexSideKm(options.layers.length)
    if (!inRange(options.coarsestSideKm, minimum, MAX_GRID_STEP_KM)) {
      return `当前层数下，最粗层边长应在 ${minimum}–${MAX_GRID_STEP_KM} km 之间。`
    }
  }

  for (const [index, layer] of options.layers.entries()) {
    const label = `第 ${index + 1} 层`
    if (
      options.shape === 'square' &&
      !inRange(getGridStepKm(options, index), MIN_GRID_STEP_KM, MAX_GRID_STEP_KM)
    ) {
      return `${label}的网格大小应在 ${MIN_GRID_STEP_KM}–${MAX_GRID_STEP_KM} km 之间。`
    }
    if (!inRange(layer.opacity, 0, 100)) return `${label}的不透明度无效。`
    if (
      !inRange(layer.minZoomKm, 0, 200_000) ||
      !inRange(layer.maxZoomKm, 0, 200_000) ||
      (layer.maxZoomKm !== 0 && layer.maxZoomKm <= layer.minZoomKm)
    ) {
      return `${label}的最大视距应大于最小视距，或设为 0 表示不限。`
    }
    if (
      !inRange(layer.west, -180, 180) ||
      !inRange(layer.east, -180, 180) ||
      !inRange(layer.south, -MERCATOR_LATITUDE_LIMIT, MERCATOR_LATITUDE_LIMIT) ||
      !inRange(layer.north, -MERCATOR_LATITUDE_LIMIT, MERCATOR_LATITUDE_LIMIT) ||
      layer.south >= layer.north ||
      layer.west === layer.east ||
      (layer.west === 180 && layer.east === -180)
    ) {
      return `${label}的经纬度范围无效。西经界可大于东经界以跨越日期变更线。`
    }
  }
  return ''
}

export function gridLayerOpacity(layer: GridLayerOptions, zoomKm: number): number {
  const { minZoomKm: min, maxZoomKm: max } = layer
  const halfRange = max === 0 ? Infinity : (max - min) / 2
  const fadeIn = min === 0 ? 1 : smoothRamp((zoomKm - min) / Math.min(min / 3, halfRange))
  const fadeOut = max === 0 ? 1 : smoothRamp((max - zoomKm) / Math.min(max / 4, halfRange))
  return (layer.opacity / 100) * fadeIn * fadeOut
}

export function gridLayerViewDistance(layer: GridLayerOptions, stepKm: number): number {
  const { minZoomKm: min, maxZoomKm: max } = layer
  const halfRange = max === 0 ? Infinity : (max - min) / 2
  const near = min + Math.min(min / 3, halfRange) / 2
  const far = max === 0 ? Infinity : max - Math.min(max / 4, halfRange) / 2
  return Math.min(far, Math.max(near, stepKm * 8))
}

function smoothRamp(value: number) {
  const x = Math.max(0, Math.min(value, 1))
  return x * x * (3 - 2 * x)
}

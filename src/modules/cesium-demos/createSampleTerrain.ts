import { CustomHeightmapTerrainProvider, GeographicTilingScheme, type Viewer } from 'cesium'

import type { SampleHeights } from '@/modules/analysis/sampleElevationProfile'

import { parkCartographic } from './sampleLocation'

const origin = parkCartographic()
const hills = [
  { x: -140, y: 235, spread: 250, height: 118 },
  { x: 285, y: -70, spread: 220, height: 170 },
  { x: -340, y: -260, spread: 165, height: 125 },
]

function heightAt(longitude: number, latitude: number) {
  const east = (longitude - origin.longitude) * 5_510_000
  const north = (latitude - origin.latitude) * 6_350_000
  if (Math.abs(east) > 6000 || Math.abs(north) > 6000) return 0
  const elevation = hills.reduce((sum, hill) => {
    const radius = Math.hypot(east - hill.x, north - hill.y) / hill.spread
    return sum + hill.height * Math.exp(-radius * radius)
  }, 0)
  return elevation + 17 * Math.exp(-(east * east + north * north) / (870 * 870))
}

export const sampleParkHeights: SampleHeights = async (points) =>
  points.map((point) => {
    const result = point.clone()
    result.height = heightAt(point.longitude, point.latitude)
    return result
  })

export function installSampleTerrain(viewer: Viewer) {
  const tilingScheme = new GeographicTilingScheme()
  const size = 33
  const previous = viewer.terrainProvider
  const provider = new CustomHeightmapTerrainProvider({
    width: size,
    height: size,
    tilingScheme,
    credit: '程序生成的园区样例高程',
    callback(x, y, level) {
      const tile = tilingScheme.tileXYToRectangle(x, y, level)
      const heights = new Float32Array(size * size)
      for (let row = 0; row < size; row++) {
        const latitude = tile.north - (tile.height * row) / (size - 1)
        for (let column = 0; column < size; column++) {
          const longitude = tile.west + (tile.width * column) / (size - 1)
          heights[row * size + column] = heightAt(longitude, latitude)
        }
      }
      return heights
    },
  })
  viewer.terrainProvider = provider
  viewer.scene.requestRender()
  return {
    destroy() {
      if (viewer.isDestroyed() || viewer.terrainProvider !== provider) return
      viewer.terrainProvider = previous
      viewer.scene.requestRender()
    },
  }
}

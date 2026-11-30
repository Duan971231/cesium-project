import { Cesium3DTileFeature, type Cesium3DTileset } from 'cesium'

export function readTilesetFeature(picked: unknown, tileset: Cesium3DTileset) {
  if (!(picked instanceof Cesium3DTileFeature) || picked.tileset !== tileset) return undefined
  return Object.fromEntries(
    picked.getPropertyIds().map((name) => [name, picked.getProperty(name) as unknown]),
  )
}

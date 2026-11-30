import { GeoJsonDataSource, type Resource, type Viewer } from 'cesium'

import { attachDataSource, checkViewer } from '@/modules/map/attachDataSource'

export interface GeoJsonLayerOptions extends GeoJsonDataSource.LoadOptions {
  source: string | Resource | object
  signal?: AbortSignal
}

export async function addGeoJsonLayer(
  viewer: Viewer,
  { source, signal, ...options }: GeoJsonLayerOptions,
) {
  checkViewer(viewer, signal)
  const dataSource = await GeoJsonDataSource.load(source, options)
  return attachDataSource(viewer, dataSource, signal)
}

import { CzmlDataSource, type Resource, type Viewer } from 'cesium'

import { attachDataSource, checkViewer } from '@/modules/map/attachDataSource'

export async function addCzmlLayer(
  viewer: Viewer,
  source: string | Resource | object,
  options: CzmlDataSource.LoadOptions & { signal?: AbortSignal } = {},
) {
  const { signal, ...loadOptions } = options
  checkViewer(viewer, signal)
  const dataSource = await CzmlDataSource.load(source, loadOptions)
  return attachDataSource(viewer, dataSource, signal)
}

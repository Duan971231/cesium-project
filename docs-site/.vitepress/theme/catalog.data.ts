import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { chapters } from '../chapters'

const lessons: Record<string, string> = {
  '1-1': 'viewer',
  '1-1-4': 'visual',
  '2-1': 'imagery',
  '2-2': 'terrain',
  '2-3': 'entity',
  '2-3-6': 'coordinates',
  '2-3-7': 'data',
  '2-3-9': 'data',
  '2-3-10': 'clock',
  '2-4': 'primitive',
  '2-5': 'model',
  '2-5-3': 'clock',
  '2-5-4': 'clock',
  '4-1': 'analysis',
  '4-1-6': 'ocean',
  '4-2': 'material',
  '5-1': 'scene',
  '5-1-1': 'shader',
  '5-1-2': 'shader',
  '5-2': 'material',
  '5-2-1': 'camera',
  '5-2-2': 'camera',
  '5-2-3': 'camera',
  '5-2-4': 'primitive',
  '5-2-6': 'clock',
  '5-2-11': 'cloud',
  '5-3': 'particles',
  '6-1': 'material',
  '6-2': 'shader',
  '6-2-1': 'tiles',
  '6-2-2': 'tiles',
  '6-2-3': 'tiles',
  '6-2-4': 'ocean',
  '6-3': 'material',
  '7-1': 'analysis',
  '7-2': 'visual',
}

async function load() {
  // Node 24 直接读取目录，避免文档打包器沿着 load() 打包整个场景。
  const url = pathToFileURL(resolve('src/modules/cesium-demos/demoCatalog.ts'))
  const { demoCatalog }: typeof import('../../../src/modules/cesium-demos/demoCatalog') =
    await import(url.href)
  return demoCatalog.flatMap(({ title, demos }) =>
    demos.map(({ id, title: name, file, preview, only3D }) => {
      const slug = lessons[id] ?? lessons[id.slice(0, id.lastIndexOf('-'))]
      const link = '/learn/' + slug
      const chapter = chapters.find((c) => c.items.some((i) => i.link === link))
      if (!chapter) throw new Error('缺少案例对应笔记：' + id)
      return {
        id,
        name: name.replace(/^\S+ /, ''),
        file,
        preview,
        only3D,
        link,
        category: title.replace(/^\S+ /, ''),
        level: chapter.text,
      }
    }),
  )
}

export declare const data: Awaited<ReturnType<typeof load>>
export default { load }

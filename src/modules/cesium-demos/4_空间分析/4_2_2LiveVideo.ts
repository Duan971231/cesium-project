import type { Viewer } from 'cesium'

import video from './4_2_1Video'
// 原菜单与 4-2-1 指向同一个 Vue 文件。复用纹理展示，流地址需支持浏览器原生播放和跨域访问。
export default function start(viewer: Viewer, signal?: AbortSignal) {
  const url = import.meta.env['VITE_DEMO_LIVE_URL']?.trim()
  if (!url) throw new Error('请配置 VITE_DEMO_LIVE_URL 并重启开发服务。')
  return video(viewer, signal, url)
}

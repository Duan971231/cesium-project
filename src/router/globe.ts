import { ref } from 'vue'

export const loadingGlobe = ref(false)
export const loadGlobe = () => import('@/views/GlobeView.vue')

// 只在首页完成加载后预热路由，预热本身不创建 Viewer。
export function scheduleGlobePreload() {
  const connection = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string }
    }
  ).connection
  if (connection?.saveData || /2g|3g/.test(connection?.effectiveType ?? '')) return

  let idle: number | undefined
  let timer: number | undefined
  function preload() {
    if (document.hidden || loadingGlobe.value) return
    void loadGlobe().catch(() => {
      // 弱网预热失败不影响首页，由实际导航处理加载错误。
    })
  }
  function schedule() {
    if (typeof window.requestIdleCallback === 'function') idle = window.requestIdleCallback(preload)
    else timer = window.setTimeout(preload, 1500)
  }
  if (document.readyState === 'complete') schedule()
  else window.addEventListener('load', schedule, { once: true })

  return () => {
    window.removeEventListener('load', schedule)
    if (idle !== undefined) window.cancelIdleCallback(idle)
    window.clearTimeout(timer)
  }
}

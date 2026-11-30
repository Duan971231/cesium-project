import { loadEnv } from 'vite'

export function getAppBase(mode: string): string {
  const path = loadEnv(mode, process.cwd(), 'VITE_APP_BASE').VITE_APP_BASE?.trim() || '/'
  if (!path.startsWith('/') || path.startsWith('//') || /[?#\\]/.test(path)) {
    throw new Error('VITE_APP_BASE 应为部署路径，例如 / 或 /shanhai/。')
  }
  return path.endsWith('/') ? path : `${path}/`
}

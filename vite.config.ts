import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import vueDevTools from 'vite-plugin-vue-devtools'

import { getAppBase } from './config/app-base.ts'

export default defineConfig(({ mode }) => {
  const base = getAppBase(mode)
  return {
    base,
    plugins: [vue(), vueDevTools()],
    server: {
      proxy: { [`${base}docs-content/`]: { target: 'http://127.0.0.1:6174', ws: true } },
    },
    preview: { proxy: {} },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  }
})

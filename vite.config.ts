import { fileURLToPath, URL } from 'node:url'

import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import vueDevTools from 'vite-plugin-vue-devtools'

import { getAppBase } from './config/app-base.ts'

export default defineConfig(({ mode }) => {
  const base = getAppBase(mode)
  return {
    base,
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              // 首页也要用动态导入助手，不能让它把整个引擎带入首屏。
              { name: 'preload', test: /vite\/preload-helper/, priority: 10 },
              // 合并多处共享的引擎代码，低频功能留在各自的异步入口。
              {
                name: 'cesium',
                test: /node_modules[\\/](?:@cesium|cesium)[\\/]/,
                minShareCount: 3,
              },
            ],
          },
        },
      },
    },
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

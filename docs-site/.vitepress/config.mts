import type { ConfigEnv } from 'vite'
import { defineConfig } from 'vitepress'

import { getAppBase } from '../../config/app-base.ts'

export default ({ mode }: ConfigEnv) =>
  defineConfig({
    title: '山海集文档',
    lang: 'zh-CN',
    base: `${getAppBase(mode)}docs-content/`,
    outDir: '../dist/docs-content',
    cacheDir: '../node_modules/.cache/vitepress',
  })

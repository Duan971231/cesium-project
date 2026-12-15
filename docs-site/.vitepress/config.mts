import type { ConfigEnv } from 'vite'
import { defineConfig } from 'vitepress'

import { getAppBase } from '../../config/app-base.ts'

import { chapters } from './chapters'
import { apiSidebar, guideSidebar } from './handbook'

const caseSidebar = [
  { text: '所有案例', link: '/cases' },
  ...chapters.map((chapter) => ({ ...chapter, text: chapter.text + ' · 案例解析' })),
]

export default ({ mode }: ConfigEnv) =>
  defineConfig({
    title: '山海集文档',
    lang: 'zh-CN',
    description: '山海集 · Cesium 学习笔记与在线案例',
    themeConfig: {
      nav: [
        { text: '首页', link: '/' },
        { text: '学习文档', link: '/guide/intro', activeMatch: '^/guide/' },
        { text: 'API 速查', link: '/api/reference', activeMatch: '^/api/' },
        { text: '案例中心', link: '/cases', activeMatch: '^/(cases|learn/)' },
        { text: '实战专题', link: '/topics' },
        { text: '问题集锦', link: '/faq' },
        { text: '资源导航', link: '/resources' },
      ],
      sidebar: {
        '/guide/': guideSidebar,
        '/api/': apiSidebar,
        '/cases': caseSidebar,
        '/learn/': caseSidebar,
      },
      search: { provider: 'local' },
      outline: { label: '本页目录', level: [2, 3] },
      docFooter: { prev: '上一篇', next: '下一篇' },
      sidebarMenuLabel: '打开目录',
      returnToTopLabel: '回到顶部',
    },
    base: `${getAppBase(mode)}docs-content/`,
    outDir: '../dist/docs-content',
    cacheDir: '../node_modules/.cache/vitepress',
  })

import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'

import CaseGallery from './CaseGallery.vue'
import Layout from './DocsLayout.vue'
import SectionIndex from './SectionIndex.vue'
import WorkbenchLink from './WorkbenchLink.vue'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('CaseGallery', CaseGallery)
    app.component('SectionIndex', SectionIndex)
    app.component('WorkbenchLink', WorkbenchLink)
  },
} satisfies Theme

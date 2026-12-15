<script setup lang="ts">
import { useData, withBase } from 'vitepress'
import DefaultTheme from 'vitepress/theme'

import WorkbenchLink from './WorkbenchLink.vue'

const { site, page } = useData()
</script>

<template>
  <DefaultTheme.Layout>
    <template #doc-before>
      <div v-if="page.relativePath.startsWith('learn/')" class="section-note">
        <a :href="withBase('/cases.html')">案例中心</a> / 山海集案例解析 ·
        <a :href="withBase('/guide/intro.html')">从零学习 Cesium</a>
      </div>
    </template>
    <template #home-hero-image>
      <img class="planet" :src="site.base.replace(/docs-content\/$/, '') + 'K2.png'" alt="" />
    </template>
    <template #nav-bar-content-after>
      <WorkbenchLink class="desk">工作台 ↗</WorkbenchLink>
    </template>
  </DefaultTheme.Layout>
</template>

<style scoped>
:deep(.vp-doc td code) {
  overflow-wrap: anywhere;
  white-space: normal;
}
.section-note {
  margin-bottom: 20px;
  color: var(--vp-c-text-2);
  font-size: 14px;
}
.section-note a {
  color: var(--vp-c-brand-1);
}
.planet {
  width: min(72%, 320px);
  height: 100%;
  object-fit: contain;
  position: relative;
  filter: drop-shadow(0 24px 38px #6660ab55);
}
.desk {
  margin-left: 16px;
  font-size: 14px;
  font-weight: 600;
  color: var(--vp-c-brand-1);
}
@media (max-width: 959px) {
  .desk {
    display: none;
  }
}
</style>

<script setup lang="ts">
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import { RouterView } from 'vue-router'

import { ElConfigProvider } from '@/common/elementPlus'
import { loadingGlobe } from '@/router/globe'
</script>

<template>
  <ElConfigProvider :locale="zhCn" size="small">
    <RouterView />
    <div v-if="loadingGlobe" class="globe-loading" role="status">正在加载地图工作台…</div>
  </ElConfigProvider>
</template>

<style scoped>
.globe-loading {
  position: fixed;
  inset: 0;
  z-index: 10;
  display: grid;
  place-items: center;
  background: #080d19;
  color: #d1dcf1;
}
</style>

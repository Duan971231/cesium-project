<script setup lang="ts">
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import { RouterView } from 'vue-router'

import { ElConfigProvider } from '@/common/elementPlus'
</script>

<template>
  <ElConfigProvider :locale="zhCn" size="small">
    <RouterView />
  </ElConfigProvider>
</template>

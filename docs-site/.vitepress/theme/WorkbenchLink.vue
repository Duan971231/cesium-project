<script setup lang="ts">
import { useData } from 'vitepress'

const { site } = useData()
defineProps<{ demo?: string }>()
</script>

<template>
  <a
    :href="
      site.base.replace(/docs-content\/$/, '') +
      'globe' +
      (demo ? '?demo=' + encodeURIComponent(demo) : '')
    "
    target="_blank"
    rel="noopener"
    ><slot>打开地图工作台 ↗</slot></a
  >
</template>

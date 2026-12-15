<script setup lang="ts">
import { withBase } from 'vitepress'

import { chapters } from '../chapters'
import { apiSidebar, guideSidebar } from '../handbook'

defineProps<{ section: 'guide' | 'api' | 'cases' }>()

// 入门页和速查页已列出各自的第一组链接，正文索引从下一组开始。
const sections = { guide: guideSidebar.slice(1), api: apiSidebar.slice(1), cases: chapters }
</script>

<template>
  <div class="section-index">
    <section v-for="group in sections[section]" :key="group.text">
      <strong>{{ group.text }}</strong>
      <div class="links">
        <a v-for="item in group.items" :key="item.link" :href="withBase(item.link + '.html')">
          {{ item.text }}
        </a>
      </div>
    </section>
  </div>
</template>

<style scoped>
.section-index section {
  margin-block: 20px;
}
.links {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr));
  gap: 6px 16px;
  margin-top: 8px;
}
.links a {
  overflow-wrap: anywhere;
  font-size: 14px;
  text-decoration: none;
}
.links a:hover {
  text-decoration: underline;
}
</style>

<script setup lang="ts">
import 'element-plus/theme-chalk/base.css'
import 'element-plus/theme-chalk/el-button.css'
import 'element-plus/theme-chalk/el-input.css'

import { ElButton } from 'element-plus/es/components/button/index'
import { ElInput } from 'element-plus/es/components/input/index'
import { useData, withBase } from 'vitepress'
import { computed, ref } from 'vue'

import { data } from './catalog.data'
import WorkbenchLink from './WorkbenchLink.vue'

const props = defineProps<{ ids?: string }>()
const { site, page } = useData()
const related = computed(() =>
  data.filter(
    (d) =>
      d.link + '.md' === '/' + page.value.relativePath && !props.ids?.split(' ').includes(d.id),
  ),
)
const category = ref('')
const level = ref('')
const query = ref('')
const sourceDialog = ref<HTMLDialogElement>()
const source = ref<(typeof data)[number]>()
const sourcePath = computed(() =>
  source.value ? 'src/modules/cesium-demos/' + source.value.file : '',
)
const copyStatus = ref('')

function openSource(item: (typeof data)[number]) {
  source.value = item
  copyStatus.value = ''
  sourceDialog.value?.showModal()
}

async function copyPath() {
  const path = sourcePath.value
  if (!path) return
  try {
    await navigator.clipboard.writeText(path)
    if (sourcePath.value === path) copyStatus.value = '已复制'
  } catch {
    if (sourcePath.value === path) copyStatus.value = '请选中路径手动复制'
  }
}

const categories = [...new Set(data.map((item) => item.category))]
const levels = [...new Set(data.map((item) => item.level))]
const matches = computed(() => {
  if (props.ids)
    return props.ids.split(' ').map((id) => {
      const item = data.find((d) => d.id === id)
      if (!item) throw new Error('案例不存在：' + id)
      return item
    })
  const keyword = query.value.trim().toLowerCase()
  return data.filter(
    (d) =>
      (!category.value || d.category === category.value) &&
      (!level.value || d.level === level.value) &&
      [d.id, d.name, d.file, d.category].some((s) => s.toLowerCase().includes(keyword)),
  )
})
</script>

<template>
  <div v-if="!ids" class="filters">
    <ElInput
      v-model="query"
      id="case-filter"
      clearable
      aria-label="搜索案例"
      placeholder="搜索名称、编号或源码文件"
    />
    <select v-model="category" aria-label="案例分类">
      <option value="">全部分类</option>
      <option v-for="c in categories" :key="c">{{ c }}</option>
    </select>
    <select v-model="level" aria-label="案例难度">
      <option value="">全部难度</option>
      <option v-for="l in levels" :key="l">{{ l }}</option>
    </select>
    <span role="status">{{ matches.length }} / {{ data.length }} 个案例</span>
  </div>
  <p v-if="!matches.length">没有匹配的案例，请清空关键词或放宽筛选条件。</p>
  <div class="gallery">
    <article v-for="d in matches" :key="d.id">
      <WorkbenchLink :demo="d.id">
        <img
          :src="site.base.replace(/docs-content\/$/, '') + 'demos/cesium-image/' + d.preview"
          alt=""
          loading="lazy"
        />
        <strong>{{ d.name }} ↗</strong>
      </WorkbenchLink>
      <small>{{ d.id }} · {{ d.category }} · {{ d.level }}{{ d.only3D ? ' · 仅 3D' : '' }}</small>
      <footer class="card-actions">
        <a v-if="d.link + '.md' !== '/' + page.relativePath" :href="withBase(d.link + '.html')">
          案例解析 <span aria-hidden="true">→</span>
        </a>
        <ElButton link class="source-link" aria-haspopup="dialog" @click="openSource(d)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16"
              stroke="currentColor"
              stroke-width="1.8"
            />
          </svg>
          源码位置
        </ElButton>
      </footer>
    </article>
  </div>
  <dialog ref="sourceDialog" aria-label="源码位置" @click.self="sourceDialog?.close()">
    <div class="source-content">
      <b>源码位置 · {{ source?.name }}</b>
      <p>相对于项目根目录</p>
      <code>{{ sourcePath }}</code>
      <div class="dialog-actions">
        <span role="status">{{ copyStatus }}</span>
        <ElButton link @click="sourceDialog?.close()">关闭</ElButton>
        <ElButton type="primary" @click="copyPath">复制路径</ElButton>
      </div>
    </div>
  </dialog>
  <details v-if="related.length">
    <summary>本篇更多案例（{{ related.length }}）</summary>
    <ul>
      <li v-for="d in related" :key="d.id">
        <WorkbenchLink :demo="d.id">{{ d.id }} · {{ d.name }} ↗</WorkbenchLink>
      </li>
    </ul>
  </details>
</template>

<style scoped>
.filters {
  --el-fill-color-blank: var(--vp-c-bg);
  --el-text-color-regular: var(--vp-c-text-1);
  --el-border-color: var(--vp-c-divider);
}
.filters,
.gallery {
  display: grid;
  gap: 16px;
  margin: 24px 0;
}
.filters {
  grid-template-columns: minmax(0, 1fr) auto auto auto;
  align-items: center;
  font-size: 14px;
}
.filters select {
  appearance: auto;
  background: var(--vp-c-bg-soft);
  border-radius: 8px;
  padding: 6px 12px;
}
.gallery {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr));
}
article {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--vp-c-divider);
  border-radius: 14px;
  overflow: hidden;
  background: var(--vp-c-bg-soft);
  overflow-wrap: anywhere;
  max-width: 420px;
}
article:hover {
  border-color: var(--vp-c-brand-1);
}
article a,
small,
strong,
details {
  display: block;
}
article a {
  text-decoration: none;
}
img {
  width: 100%;
  aspect-ratio: 16/9;
  object-fit: cover;
  background: #132036;
}
strong,
small,
details {
  margin: 10px 16px 0;
}
small {
  padding-bottom: 14px;
}
.card-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: auto 16px 0;
  padding: 10px 0;
  border-top: 1px solid var(--vp-c-divider);
  font-size: 14px;
  font-weight: 500;
}
.card-actions .source-link,
.dialog-actions .el-button.is-link {
  color: var(--vp-c-text-2);
  font-size: 14px;
  padding: 0;
}
.card-actions .source-link {
  margin-left: auto;
}
.source-link svg {
  margin-right: 5px;
}
.card-actions .source-link:hover,
.dialog-actions .el-button.is-link:hover {
  color: var(--vp-c-brand-1);
}
dialog {
  margin: auto;
  padding: 0;
  width: min(460px, 90vw);
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  border: 1px solid var(--vp-c-divider);
  border-radius: 16px;
  box-shadow: var(--vp-shadow-3);
}
dialog::backdrop {
  background: rgb(15 23 42 / 45%);
}
.source-content {
  padding: 22px;
  overflow-wrap: anywhere;
}
.source-content p,
.dialog-actions span {
  font-size: 13px;
  color: var(--vp-c-text-2);
}
.source-content p {
  margin: 12px 0 4px;
}
.source-content code {
  display: block;
  padding: 12px;
  user-select: all;
  white-space: normal;
}
.dialog-actions {
  display: flex;
  align-items: center;
  margin-top: 18px;
}
.dialog-actions span {
  margin-right: auto;
}
small,
details {
  color: var(--vp-c-text-2);
  font-size: 13px;
  line-height: 1.6;
}
summary {
  cursor: pointer;
}
@media (max-width: 760px), (min-width: 960px) and (max-width: 1120px) {
  .filters {
    grid-template-columns: 1fr 1fr;
  }
  .filters > :first-child {
    grid-column: 1/-1;
  }
}
</style>

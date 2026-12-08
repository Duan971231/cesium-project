<script setup lang="ts">
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/slider/style/css'
import 'element-plus/es/components/switch/style/css'
import 'element-plus/es/components/upload/style/css'

import type { Viewer } from 'cesium'
import { ElButton, ElInput, ElSlider, ElSwitch, ElUpload } from 'element-plus'
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue'

import { ElSelect } from '@/common/elementPlus'
import type { MapSceneMode } from '@/modules/map/useMapControls'

import { demoCatalog } from '../demoCatalog'
import { createDemoManager } from '../demoManager'
import type { DemoControl } from '../demoTypes'

import DemoChart from './DemoChart.vue'

const props = defineProps<{
  viewer: Viewer | null
  sceneMode: MapSceneMode
  morphing: boolean
  initialDemo: string
}>()
const demos = demoCatalog.flatMap((group) => group.demos)
const query = ref('')
const normalize = (text: string) => text.trim().toLowerCase().replace(/[._]/g, '-')
const matches = computed(() => {
  const keyword = normalize(query.value)
  return new Set(
    demos
      .filter((demo) => normalize(`${demo.title} ${demo.file}`).includes(keyword))
      .map((demo) => demo.id),
  )
})
const initialId = props.initialDemo === 'hexGrid' ? '1-1-4' : props.initialDemo
const selection = ref(demos.some((demo) => demo.id === initialId) ? initialId : '')
const gallery = useTemplateRef('gallery')
const previews = `${import.meta.env.BASE_URL}demos/cesium-image/`
const failedPreviews = ref(new Set<string>())

watch(gallery, (root, _, cleanup) => {
  if (!root) return
  const images = root.querySelectorAll<HTMLImageElement>('img[data-preview]')
  function load(image: HTMLImageElement) {
    const url = image.dataset['preview']
    if (url) image.src = url
  }
  if (typeof IntersectionObserver === 'undefined') {
    images.forEach(load)
    return
  }
  // Limit prefetching to the scrollable gallery, including one screen ahead.
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        observer.unobserve(entry.target)
        load(entry.target as HTMLImageElement)
      }
    },
    { root, rootMargin: '0px 0px 480px' },
  )
  images.forEach((image) => observer.observe(image))
  cleanup(() => observer.disconnect())
})

const active = computed(() => demos.find((demo) => demo.id === selection.value))
const supported = computed(
  // 场景切换示例自身会触发 morph，过渡期间保留它的定时器和取消函数。
  () =>
    active.value?.id === '5-1-5' ||
    (!props.morphing && (!active.value?.only3D || props.sceneMode === '3D')),
)
const controls = shallowRef<DemoControl[]>([])
const state = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
const message = ref('')
const controlError = ref('')
const manager = createDemoManager()

watch(
  [() => props.viewer, active, supported],
  async ([viewer, demo, canRun], _, onCleanup) => {
    controls.value = []
    state.value = 'idle'
    message.value = ''
    controlError.value = ''
    if (!viewer || !demo || !canRun) return

    let activeRun = true
    onCleanup(() => {
      activeRun = false
      manager.stop()
    })
    state.value = 'loading'
    try {
      const loaded = await manager.start(viewer, demo.load)
      if (!activeRun || !loaded) return
      controls.value = loaded
      state.value = 'ready'
    } catch (error) {
      if (!activeRun) return
      message.value = error instanceof Error ? error.message : '无法加载该示例。'
      state.value = 'error'
    }
  },
  { immediate: true },
)

async function run(action: () => void | Promise<void>) {
  const session = manager.signal
  if (!session || session.aborted) return
  controlError.value = ''
  try {
    await action()
    if (!session.aborted) controls.value = [...controls.value]
  } catch (error) {
    if (!session.aborted)
      controlError.value = error instanceof Error ? error.message : '无法应用此设置。'
  }
}

function toggleDemo(id: string) {
  selection.value = selection.value === id ? '' : id
}
</script>

<template>
  <section class="demo-panel" aria-label="Cesium 示例">
    <div class="demo-search">
      <ElInput v-model="query" clearable placeholder="搜索示例编号或名称" aria-label="搜索示例" />
      <ElButton
        v-if="active"
        class="stop-demo"
        :title="`停止 ${active.title}`"
        @click="selection = ''"
      >
        取消示例
      </ElButton>
    </div>
    <div v-if="active && (state !== 'ready' || controls.length || morphing)" class="demo-settings">
      <p v-if="!viewer" role="status">等待地球就绪…</p>
      <p v-else-if="morphing" role="status">正在切换场景…</p>
      <p v-else-if="!supported" role="status">请切换到 3D 运行此示例。</p>
      <p v-else-if="state === 'loading'" role="status">正在加载示例…</p>
      <p v-else-if="message" role="status">{{ message }}</p>

      <div v-if="state === 'ready'" class="demo-controls">
        <template v-for="control in controls" :key="control.label">
          <ElButton class="app-action" v-if="control.type === 'button'" @click="run(control.run)">
            {{ control.label }}
          </ElButton>
          <label v-else-if="control.type === 'switch'" class="switch-control">
            <ElSwitch
              :model-value="control.value()"
              @change="(value) => run(() => control.change(Boolean(value)))"
            />
            {{ control.label }}
          </label>
          <label v-else-if="control.type === 'range'" class="range-control">
            <span
              >{{ control.label }} <output>{{ Number(control.value().toFixed(2)) }}</output></span
            >
            <ElSlider
              :show-tooltip="false"
              :min="control.min"
              :max="control.max"
              :step="control.step"
              :model-value="control.value()"
              @input="(value) => run(() => control.change(Number(value)))"
            />
          </label>
          <label v-else-if="control.type === 'select'" class="select-label">
            <span>{{ control.label }}</span>
            <ElSelect
              :model-value="control.value()"
              @change="(value) => run(() => control.change(String(value)))"
              :options="[...control.options]"
            />
          </label>
          <div v-else-if="control.type === 'file'" class="select-label">
            <span>{{ control.label }}</span>
            <ElUpload
              :accept="control.accept"
              :auto-upload="false"
              :show-file-list="false"
              :on-change="
                (file, files) => {
                  files.length = 0
                  const raw = file.raw
                  if (raw) run(() => control.change(raw))
                }
              "
            >
              <ElButton>选择文件</ElButton>
            </ElUpload>
          </div>
          <DemoChart
            v-else
            :label="control.label"
            :x-unit="control.xUnit"
            :y-unit="control.yUnit"
            :points="control.points()"
          />
        </template>
      </div>

      <p v-if="controlError" role="alert">{{ controlError }}</p>
    </div>

    <div ref="gallery" class="demo-gallery" aria-label="示例目录">
      <p v-if="!matches.size" role="status">没有匹配的示例</p>
      <section
        v-for="group in demoCatalog"
        v-show="group.demos.some((demo) => matches.has(demo.id))"
        :key="group.title"
        class="demo-group"
      >
        <h3>{{ group.title }}</h3>
        <div class="demo-grid">
          <ElButton
            v-for="demo in group.demos"
            v-show="matches.has(demo.id)"
            :key="demo.id"
            :data-demo-id="demo.id"
            :aria-pressed="demo.id === selection"
            class="app-action demo-card"
            @click="toggleDemo(demo.id)"
          >
            <span class="demo-preview">
              <span v-if="!demo.preview || failedPreviews.has(demo.id)" class="missing-preview"
                >暂无预览</span
              >
              <img
                v-else
                :data-preview="`${previews}${demo.preview}`"
                width="320"
                height="200"
                alt=""
                loading="lazy"
                decoding="async"
                @error="failedPreviews.add(demo.id)"
              />
              <span v-if="demo.only3D && sceneMode !== '3D'" class="mode-label">仅 3D</span>
            </span>
            <span class="card-title">{{ demo.title }}</span>
          </ElButton>
        </div>
      </section>
    </div>
  </section>
</template>

<style scoped>
.demo-panel {
  display: flex;
  max-height: inherit;
  flex-direction: column;
  color: #dbe9ff;
  font-size: 0.8rem;
}
h3 {
  margin: 0;
}
.demo-search {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 13px 0;
}
.demo-search .el-input {
  min-width: 0;
}
.stop-demo {
  flex: none;
  border-color: #536c90;
  background: #1a2c47;
  color: #e9f2ff;
}
.stop-demo:hover {
  border-color: #e28d98;
  background: #482636;
  color: #ffdce1;
}
.demo-gallery {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  padding: 13px;
}
.demo-gallery {
  margin-block: 13px;
  padding-block: 0;
}
.demo-group + .demo-group {
  margin-top: 16px;
}
.demo-group h3 {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
  color: #b5c9e3;
  font-size: 0.79rem;
  font-weight: 650;
}
.demo-group h3::after {
  height: 1px;
  flex: 1;
  background: #2b3d58;
  content: '';
}
.demo-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}
.demo-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #304764;
  border-radius: 7px;
  background: #192940;
  color: #e1ebfa;
  text-align: left;
}
.demo-card:hover {
  border-color: #6889b1;
  background: #213754;
}
.demo-card[aria-pressed='true'] {
  border-color: #82baf9;
  background: #244468;
}
.demo-preview {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 8 / 5;
  overflow: hidden;
  background: #0e1b2e;
}
.missing-preview {
  display: grid;
  height: 100%;
  place-items: center;
  color: #aabbd4;
}
.demo-preview img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.mode-label {
  position: absolute;
  right: 5px;
  bottom: 5px;
  border-radius: 4px;
  padding: 2px 5px;
  background: #111c30e8;
  color: #e1edff;
  font-size: 0.63rem;
  white-space: nowrap;
}
.card-title {
  display: flex;
  width: 100%;
  min-height: 31px;
  flex: auto;
  align-items: center;
  padding: 5px 7px;
  border-top: 1px solid #ffffff12;
  font-size: 0.75rem;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.demo-settings {
  display: grid;
  gap: 8px;
  padding: 10px 13px 0;
}
.select-label,
.range-control,
.demo-controls {
  display: grid;
  gap: 7px;
  min-width: 0;
}
.demo-controls {
  gap: 12px;
}
.range-control > span {
  display: flex;
  justify-content: space-between;
  gap: 5px;
}
.switch-control {
  display: flex;
  align-items: center;
  gap: 8px;
}
.demo-settings button {
  min-height: 33px;
  max-width: 100%;
  border: 1px solid #3d5477;
  border-radius: 6px;
  padding: 4px 8px;
  background: #1a2c47;
  color: #e9f2ff;
  font: inherit;
}
.demo-settings button {
  justify-self: start;
}
.demo-settings button:hover {
  background: #284669;
}
p {
  margin: 0;
  color: #afc3df;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
[role='alert'] {
  color: #ffc4a5;
}
@media (max-width: 450px) {
  .demo-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

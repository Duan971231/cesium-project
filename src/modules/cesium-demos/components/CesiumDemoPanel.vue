<script setup lang="ts">
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/slider/style/css'
import 'element-plus/es/components/switch/style/css'
import 'element-plus/es/components/upload/style/css'

import type { Viewer } from 'cesium'
import { ElButton, ElSlider, ElSwitch, ElUpload } from 'element-plus'
import { computed, nextTick, ref, shallowRef, useTemplateRef, watch } from 'vue'

import { ElSelect } from '@/common/elementPlus'
import AppIcon from '@/components/AppIcon.vue'
import type { MapSceneMode } from '@/modules/map/useMapControls'

import { demoCatalog } from '../demoCatalog'
import type { DemoControl } from '../demoTypes'

import DemoChart from './DemoChart.vue'

const props = defineProps<{
  viewer: Viewer | null
  sceneMode: MapSceneMode
  morphing: boolean
  initialDemo: string
}>()
const demos = demoCatalog.flatMap((group) => group.demos)
const selection = ref(demos.some((demo) => demo.id === props.initialDemo) ? props.initialDemo : '')
const showDetails = ref(Boolean(selection.value))
const gallery = useTemplateRef('gallery')
const detailTitle = useTemplateRef('detailTitle')
const previews = `${import.meta.env.BASE_URL}demos/previews/`
const attempt = ref(0)
const active = computed(() => demos.find((demo) => demo.id === selection.value))
const supported = computed(
  () => !props.morphing && (!active.value?.only3D || props.sceneMode === '3D'),
)
const controls = shallowRef<DemoControl[]>([])
const state = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
const message = ref('')
const controlError = ref('')
let currentSession: AbortSignal | undefined

watch(
  [() => props.viewer, active, supported, attempt],
  async ([viewer, demo, canRun], _, onCleanup) => {
    controls.value = []
    state.value = 'idle'
    message.value = ''
    controlError.value = ''
    if (!viewer || !demo || !canRun) return

    const controller = new AbortController()
    const { signal } = controller
    currentSession = signal
    const resources: { destroy: () => void }[] = []
    function clean() {
      controller.abort()
      for (const resource of resources.splice(0).reverse()) {
        try {
          resource.destroy()
        } catch (error) {
          console.error('示例资源释放失败', error)
        }
      }
    }
    onCleanup(clean)
    state.value = 'loading'
    try {
      const start = await demo.load()
      if (signal.aborted) return
      const loaded = await start({
        viewer,
        signal,
        own(resource) {
          if (signal.aborted) resource.destroy()
          else resources.push(resource)
        },
        report(value) {
          if (!signal.aborted) message.value = value
        },
      })
      if (signal.aborted) return
      controls.value = loaded
      state.value = 'ready'
    } catch (error) {
      if (signal.aborted) return
      message.value = error instanceof Error ? error.message : '无法加载该示例。'
      state.value = 'error'
      clean()
    }
  },
  { immediate: true },
)

async function run(action: () => void | Promise<void>) {
  const session = currentSession
  if (!session || session.aborted) return
  controlError.value = ''
  try {
    await action()
  } catch (error) {
    if (!session.aborted)
      controlError.value = error instanceof Error ? error.message : '无法应用此设置。'
  }
}

async function openDemo(id: string) {
  selection.value = id
  showDetails.value = true
  await nextTick()
  detailTitle.value?.focus({ preventScroll: true })
}

async function returnToGallery(stop = false) {
  const selectedId = selection.value
  if (stop) selection.value = ''
  showDetails.value = false
  await nextTick()
  gallery.value?.querySelector<HTMLButtonElement>(`[data-demo-id="${selectedId}"]`)?.focus()
}
</script>

<template>
  <section class="demo-panel" aria-label="Cesium 示例">
    <header class="demo-header" v-if="active && !showDetails">
      <ElButton
        class="app-action current-demo"
        :aria-label="`返回 ${active.title} 的设置`"
        @click="openDemo(active.id)"
      >
        <span>{{ active.title }}</span>
        <AppIcon name="chevron" />
      </ElButton>
    </header>
    <header v-else-if="active" class="demo-header">
      <ElButton class="app-action back-button" @click="returnToGallery()">
        <AppIcon name="chevron" />
        返回目录
      </ElButton>
      <ElButton class="app-action stop-button" @click="returnToGallery(true)">停止示例</ElButton>
    </header>

    <div v-show="!showDetails" ref="gallery" class="demo-gallery" aria-label="示例目录">
      <section v-for="group in demoCatalog" :key="group.title" class="demo-group">
        <h3>{{ group.title }}</h3>
        <div class="demo-grid">
          <ElButton
            v-for="demo in group.demos"
            :key="demo.id"
            :data-demo-id="demo.id"
            :aria-current="demo.id === selection ? 'true' : undefined"
            class="app-action demo-card"
            @click="openDemo(demo.id)"
          >
            <span class="demo-preview">
              <img
                :src="`${previews}${demo.id}.jpg`"
                width="320"
                height="200"
                alt=""
                loading="lazy"
                decoding="async"
              />
              <span v-if="demo.only3D && sceneMode !== '3D'" class="mode-label">仅 3D</span>
            </span>
            <span class="card-title">{{ demo.title }}</span>
          </ElButton>
        </div>
      </section>
    </div>

    <div v-if="active && showDetails" class="demo-detail">
      <h2 ref="detailTitle" tabindex="-1">{{ active.title }}</h2>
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
      <ElButton
        v-if="state === 'error' || state === 'ready'"
        class="app-action restart"
        @click="attempt++"
      >
        {{ state === 'error' ? '重试' : '重置示例' }}
      </ElButton>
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
.demo-header {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 47px;
  padding: 0 14px;
  border-bottom: 1px solid #2b3d58;
  background: #162339;
}
h2,
h3 {
  margin: 0;
}
h2 {
  font-size: 0.95rem;
  font-weight: 680;
}
.demo-header button {
  display: inline-flex;
  min-width: 0;
  min-height: 30px;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  border-radius: 4px;
  color: #c1d6f3;
}
.demo-header button:hover {
  background: #283e5c;
}
.demo-header svg {
  width: 14px;
  flex: none;
}
.current-demo span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.current-demo svg {
  transform: rotate(-90deg);
}
.back-button svg {
  transform: rotate(90deg);
}
.demo-gallery,
.demo-detail {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  padding: 13px;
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
.demo-card[aria-current] {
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
.demo-detail {
  display: grid;
  gap: 12px;
  padding: 14px;
}
.demo-detail h2:focus {
  outline: none;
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
.demo-detail button {
  min-height: 33px;
  max-width: 100%;
  border: 1px solid #3d5477;
  border-radius: 6px;
  padding: 4px 8px;
  background: #1a2c47;
  color: #e9f2ff;
  font: inherit;
}
.demo-detail button {
  justify-self: start;
}
.demo-detail button:hover {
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
.demo-detail .restart {
  background: transparent;
}
@media (max-width: 450px) {
  .demo-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

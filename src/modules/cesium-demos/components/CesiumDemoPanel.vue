<script setup lang="ts">
import type { Viewer } from 'cesium'
import { computed, nextTick, ref, shallowRef, useId, useTemplateRef, watch } from 'vue'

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
const galleryTitleId = useId()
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

function selectFile(control: Extract<DemoControl, { type: 'file' }>, event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) void run(() => control.change(file))
  input.value = ''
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
    <header class="demo-header" v-if="!showDetails || !active">
      <h2 :id="galleryTitleId">功能示例</h2>
      <button
        v-if="active"
        class="current-demo"
        type="button"
        :aria-label="`返回 ${active.title} 的设置`"
        @click="openDemo(active.id)"
      >
        <span>{{ active.title }}</span>
        <AppIcon name="chevron" />
      </button>
    </header>
    <header v-else class="demo-header">
      <button class="back-button" type="button" @click="returnToGallery()">
        <AppIcon name="chevron" />
        返回目录
      </button>
      <button class="stop-button" type="button" @click="returnToGallery(true)">停止示例</button>
    </header>

    <div v-show="!showDetails" ref="gallery" class="demo-gallery" :aria-labelledby="galleryTitleId">
      <section v-for="group in demoCatalog" :key="group.title" class="demo-group">
        <h3>{{ group.title }}</h3>
        <div class="demo-grid">
          <button
            v-for="demo in group.demos"
            :key="demo.id"
            :data-demo-id="demo.id"
            :aria-current="demo.id === selection ? 'true' : undefined"
            class="demo-card"
            type="button"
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
          </button>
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
          <button v-if="control.type === 'button'" type="button" @click="run(control.run)">
            {{ control.label }}
          </button>
          <label v-else-if="control.type === 'switch'" class="switch-control">
            <input
              type="checkbox"
              :checked="control.value()"
              @change="run(() => control.change(($event.target as HTMLInputElement).checked))"
            />
            {{ control.label }}
          </label>
          <label v-else-if="control.type === 'range'" class="range-control">
            <span
              >{{ control.label }} <output>{{ Number(control.value().toFixed(2)) }}</output></span
            >
            <input
              type="range"
              :min="control.min"
              :max="control.max"
              :step="control.step"
              :value="control.value()"
              @input="run(() => control.change(($event.target as HTMLInputElement).valueAsNumber))"
            />
          </label>
          <label v-else-if="control.type === 'select'" class="select-label">
            <span>{{ control.label }}</span>
            <select
              :value="control.value()"
              @change="run(() => control.change(($event.target as HTMLSelectElement).value))"
            >
              <option v-for="option in control.options" :key="option.value" :value="option.value">
                {{ option.label }}
              </option>
            </select>
          </label>
          <label v-else-if="control.type === 'file'" class="select-label">
            <span>{{ control.label }}</span>
            <input type="file" :accept="control.accept" @change="selectFile(control, $event)" />
          </label>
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
      <button
        v-if="state === 'error' || state === 'ready'"
        class="restart"
        type="button"
        @click="attempt++"
      >
        {{ state === 'error' ? '重试' : '重置示例' }}
      </button>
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
.demo-detail select,
.demo-detail button,
.demo-detail input[type='file'] {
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
input {
  min-width: 0;
  margin: 0;
  accent-color: #8ab8ff;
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

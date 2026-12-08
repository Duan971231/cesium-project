<script setup lang="ts">
import 'element-plus/es/components/color-picker/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/slider/style/css'

import type { Viewer } from 'cesium'
import { ElButton, ElColorPicker, ElInput, ElSlider } from 'element-plus'
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'

import AppIcon from '@/components/AppIcon.vue'
import FloatingPanel from '@/components/FloatingPanel.vue'
import { usePanelDrag } from '@/composables/usePanelDrag'
import {
  defaultPlotStyle,
  PlotController,
  plotShapes,
  type PlotState,
  type PlotStyle,
  type PlotType,
} from '@/modules/plot'

import { plotToolEntries } from './plotTools'

const props = defineProps<{ viewer: Viewer | null; open: boolean }>()
defineEmits<{ close: [] }>()
const state = ref<PlotState>({ mode: 'idle' })
const defaults = ref<PlotStyle>({ ...defaultPlotStyle })
const textInput = ref<InstanceType<typeof ElInput> | null>(null)
let controller: PlotController | undefined
const styleButton = ref<InstanceType<typeof ElButton> | null>(null)
const popup = ref<HTMLElement | null>(null)

function placePopup(x: number, y: number) {
  const panel = popup.value
  if (!panel) return
  panel.style.left = Math.max(4, Math.min(x, window.innerWidth - panel.offsetWidth - 4)) + 'px'
  panel.style.top = Math.max(4, Math.min(y, window.innerHeight - panel.offsetHeight - 4)) + 'px'
}

function alignPopup() {
  const panel = popup.value
  const button = styleButton.value?.$el as HTMLElement | undefined
  if (!panel || !button || !panel.matches(':popover-open')) {
    window.removeEventListener('resize', alignPopup)
    return
  }
  const anchor = button.getBoundingClientRect()
  const bar = button.closest('aside')?.getBoundingClientRect() ?? anchor
  const right = bar.right + 8
  const left = bar.left - panel.offsetWidth - 8
  if (right + panel.offsetWidth <= window.innerWidth - 4) placePopup(right, anchor.top)
  else if (left >= 4) placePopup(left, anchor.top)
  else placePopup(anchor.left, anchor.bottom + 8)
  window.addEventListener('resize', alignPopup)
}

onUnmounted(() => window.removeEventListener('resize', alignPopup))

const { startDrag, moveDrag, endDrag } = usePanelDrag(
  () => popup.value?.getBoundingClientRect(),
  placePopup,
)

const activeType = computed(() => ('type' in state.value ? state.value.type : undefined))
const style = computed(() => ('style' in state.value ? state.value.style : defaults.value))
const shapeKind = computed(() => activeType.value && plotShapes[activeType.value].kind)
const plotText = computed({
  get: () => ('text' in state.value ? state.value.text : ''),
  set: (text) => controller?.updateText(text),
})
watch(
  () => props.open,
  (open) => {
    if (open) return
    if (popup.value?.matches(':popover-open')) popup.value.hidePopover()
    controller?.stop()
  },
)

watch(
  () => props.viewer,
  (viewer, _, cleanup) => {
    state.value = { mode: 'idle' }
    if (!viewer) return
    const plot = new PlotController(
      viewer,
      (next) => {
        state.value = next
      },
      () => props.open,
    )
    controller = plot
    cleanup(() => {
      plot.destroy()
      controller = undefined
    })
  },
  { immediate: true },
)

function selectTool(type: PlotType) {
  controller?.start(type, defaults.value)
  if (type === 'text') void nextTick(() => textInput.value?.focus())
}

function updateStyle<K extends keyof PlotStyle>(key: K, value: PlotStyle[K]) {
  const change = { [key]: value } as Pick<PlotStyle, K>
  if ('style' in state.value) controller?.updateStyle(change)
  else defaults.value = { ...defaults.value, ...change }
}
</script>

<template>
  <FloatingPanel
    class="plot-window"
    title="标绘"
    side="right"
    icon="draw"
    :hidden="!open"
    @close="$emit('close')"
  >
    <template #actions>
      <div class="panel-actions">
        <ElButton
          class="app-action"
          ref="styleButton"
          popovertarget="plot-style"
          title="样式"
          aria-label="样式"
        >
          <AppIcon name="tools" />
        </ElButton>
        <template v-if="state.mode === 'drawing'">
          <ElButton class="app-action" title="取消" aria-label="取消" @click="controller?.stop()">
            <AppIcon name="close" />
          </ElButton>
          <ElButton
            class="app-action"
            v-if="plotShapes[state.type].input !== 'fixed'"
            title="完成"
            aria-label="完成"
            :disabled="!state.canFinish"
            @click="controller?.finish()"
          >
            <AppIcon name="check" />
          </ElButton>
          <ElButton
            class="app-action"
            title="撤回上一点"
            aria-label="撤回上一点"
            :disabled="!state.pointCount"
            @click="controller?.undoLastPoint()"
          >
            <AppIcon name="undo" />
          </ElButton>
        </template>
        <ElButton
          v-if="state.mode === 'editing'"
          class="app-action delete-tool"
          title="删除"
          aria-label="删除"
          @click="controller?.deleteSelected()"
        >
          <AppIcon name="trash" />
        </ElButton>
      </div>
    </template>
    <div class="plot-panel">
      <label v-if="shapeKind === 'text'" class="plot-text">
        文本内容
        <ElInput ref="textInput" v-model="plotText" type="textarea" :rows="2" />
      </label>

      <div
        id="plot-style"
        ref="popup"
        popover="auto"
        aria-label="标绘样式"
        @toggle="alignPopup"
        @keydown.esc.stop
      >
        <div
          class="style-handle"
          title="拖动样式面板"
          @pointerdown="startDrag"
          @pointermove="moveDrag"
          @lostpointercapture="endDrag"
        >
          <AppIcon name="grip" />
          标绘样式
        </div>
        <fieldset v-if="shapeKind === 'text'" class="style-fields">
          <legend>文本样式</legend>
          <label>
            字体颜色
            <ElColorPicker
              v-if="popup"
              :clearable="false"
              color-format="hex"
              :append-to="popup"
              :model-value="style.textColor ?? defaultPlotStyle.textColor"
              @change="(value) => value && updateStyle('textColor', value)"
            />
          </label>
          <label>
            字号
            <ElSlider
              :show-tooltip="false"
              :min="10"
              :max="48"
              :model-value="style.textSize ?? defaultPlotStyle.textSize"
              @input="updateStyle('textSize', Number($event))"
            />
          </label>
        </fieldset>
        <fieldset v-else class="style-fields">
          <legend>
            {{
              state.mode === 'editing'
                ? '选中图形'
                : state.mode === 'drawing'
                  ? '当前图形'
                  : '新图形样式'
            }}
          </legend>
          <div class="color-field">
            {{ shapeKind === 'point' ? '点颜色' : '线条颜色'
            }}<ElColorPicker
              v-if="popup"
              show-alpha
              color-format="rgb"
              :clearable="false"
              :append-to="popup"
              size="small"
              :model-value="style.strokeColor"
              :aria-label="shapeKind === 'point' ? '点颜色' : '线条颜色'"
              @change="(value) => value && updateStyle('strokeColor', value)"
            />
          </div>
          <label v-if="shapeKind !== 'point'"
            >线宽
            <ElSlider
              :show-tooltip="false"
              :min="1"
              :max="16"
              :model-value="style.strokeWidth"
              @input="updateStyle('strokeWidth', Number($event))"
            />
            <output>{{ style.strokeWidth }} px</output>
          </label>
          <div class="color-field" v-if="!shapeKind || shapeKind === 'area'">
            填充颜色<ElColorPicker
              v-if="popup"
              show-alpha
              color-format="rgb"
              :clearable="false"
              :append-to="popup"
              size="small"
              :model-value="style.fillColor"
              aria-label="填充颜色"
              @change="(value) => value && updateStyle('fillColor', value)"
            />
          </div>
          <label v-if="!shapeKind || shapeKind === 'point'"
            >点大小
            <ElSlider
              :show-tooltip="false"
              :min="4"
              :max="36"
              :model-value="style.pointSize"
              @input="updateStyle('pointSize', Number($event))"
            />
            <output>{{ style.pointSize }} px</output>
          </label>
        </fieldset>
      </div>

      <div class="shape-tools" role="group" aria-label="标绘图形">
        <ElButton
          class="app-action"
          v-for="[type, tool] in plotToolEntries"
          :key="type"
          :aria-label="`绘制${tool.label}`"
          :aria-pressed="activeType === type"
          :disabled="!viewer"
          @click="selectTool(type)"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              :d="tool.path"
              :fill="tool.filled ? 'currentColor' : 'none'"
              :fill-opacity="type === 'point' ? 1 : 0.24"
            />
          </svg>
          <span>{{ tool.label }}</span>
        </ElButton>
      </div>
    </div>
  </FloatingPanel>
</template>

<style scoped>
.plot-window {
  width: min(332px, calc(100vw - 20px));
}

.plot-panel {
  display: grid;
  gap: 10px;
  padding: 4px;
}

.panel-actions {
  display: flex;
  align-items: center;
  gap: 6px;
}

.panel-actions button,
.plot-panel button {
  display: inline-flex;
  min-height: 32px;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border: 1px solid #34486a;
  border-radius: 7px;
  padding: 0 8px;
  color: #dfebff;
  font-size: 0.78rem;
}

.panel-actions button:enabled:hover,
.plot-panel button:enabled:hover,
.plot-panel button[aria-pressed='true'],
.plot-panel button[aria-expanded='true'] {
  border-color: #6b9de6;
  background: #263c5e;
}

.panel-actions button:disabled,
.plot-panel button:disabled {
  opacity: 0.55;
}

.panel-actions .delete-tool {
  border-color: #c66b82;
  background: #4b2536;
  color: #ffd6df;
}

.panel-actions {
  gap: 3px;
  margin-right: 4px;
}

.panel-actions button {
  min-height: 28px;
  width: 28px;
  padding: 0;
}

.panel-actions svg {
  width: 15px;
}

.shape-tools {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  max-height: 52dvh;
  overflow: auto;
  scrollbar-width: thin;
  padding: 3px;
  margin: -3px;
}

.shape-tools button {
  display: grid;
  min-height: 51px;
  align-content: center;
  justify-items: center;
  gap: 2px;
  padding: 4px 2px;
  white-space: nowrap;
}

.shape-tools svg {
  width: 23px;
  color: #9ac4ff;
}

.style-fields {
  max-height: 65vh;
  overflow: auto;
  display: grid;
  min-width: 0;
  margin: 0;
  border: 1px solid #34486a;
  border-radius: 7px;
  padding: 4px 8px 8px;
  color: #cbdaf0;
  font-size: 0.75rem;
}

.style-fields label {
  display: flex;
  min-height: 26px;
  align-items: center;
  gap: 5px;
}

.style-fields .el-slider {
  width: 90px;
  margin-left: auto;
}
.color-field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 30px;
}
.style-fields output {
  min-width: 2.75rem;
  text-align: right;
}

.plot-text {
  display: grid;
  gap: 4px;
  color: #cbdaf0;
  font-size: 0.78rem;
}

.plot-panel [popover] {
  position: fixed;
  inset: auto;
  margin: 0;
  box-sizing: border-box;
  width: min(260px, 90vw);
  overflow: visible;
  padding: 10px;
  border: 1px solid #34486a;
  border-radius: 8px;
  background: #142238;
  box-shadow: 0 6px 24px #0005;
}

.style-handle {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-bottom: 8px;
  color: #dfebff;
  font-size: 0.85rem;
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.style-handle:active {
  cursor: grabbing;
}

.style-handle svg {
  width: 18px;
}
</style>

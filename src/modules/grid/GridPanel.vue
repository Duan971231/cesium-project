<script setup lang="ts">
import 'element-plus/es/components/color-picker/style/css'
import 'element-plus/es/components/input-number/style/css'

import { ElButton, ElColorPicker, ElInputNumber } from 'element-plus'
import { computed, ref, watch } from 'vue'

import FloatingPanel from '@/components/FloatingPanel.vue'

import {
  createHexGridLayers,
  createSquareGridLayer,
  defaultHexGridOptions,
  defaultSquareGridOptions,
  getGridStepKm,
  type GridLayerOptions,
  type GridOptions,
  type GridShape,
  HEX_GRID_SCALE,
  MAX_GRID_LAYERS,
  MAX_GRID_STEP_KM,
  MERCATOR_LATITUDE_LIMIT,
  MIN_GRID_STEP_KM,
  minimumHexSideKm,
  validateGridOptions,
} from './options'

const emit = defineEmits<{ close: []; 'view-layer': [index: number] }>()
const options = defineModel<GridOptions>({ required: true })
const shape = defineModel<GridShape>('shape', { required: true })
const draft = ref(copyOptions(options.value))
const error = ref('')
const newestHexLayer = computed(() => {
  const current = draft.value
  if (current.shape !== 'hexagon' || current.layers.length <= options.value.layers.length)
    return undefined
  const index = current.layers.length - 1
  return current.layers[index]?.opacity ? index : undefined
})
watch(options, (value) => {
  draft.value = copyOptions(value)
  error.value = ''
})

function copyOptions(value: GridOptions): GridOptions {
  if (value.shape === 'hexagon')
    return { ...value, layers: value.layers.map((layer) => ({ ...layer })) }
  return { ...value, layers: value.layers.map((layer) => ({ ...layer })) }
}

const layerFields: {
  key: keyof GridLayerOptions
  label: string
  min: number
  max: number
  step: number
}[] = [
  { key: 'opacity', label: '不透明度（%）', min: 0, max: 100, step: 5 },
  { key: 'minZoomKm', label: '最小视距（km）', min: 0, max: 200_000, step: 1 },
  { key: 'maxZoomKm', label: '最大视距（km）', min: 0, max: 200_000, step: 1 },
  { key: 'west', label: '西经界（°）', min: -180, max: 180, step: 1 },
  { key: 'east', label: '东经界（°）', min: -180, max: 180, step: 1 },
  {
    key: 'south',
    label: '南纬界（°）',
    min: -MERCATOR_LATITUDE_LIMIT,
    max: MERCATOR_LATITUDE_LIMIT,
    step: 1,
  },
  {
    key: 'north',
    label: '北纬界（°）',
    min: -MERCATOR_LATITUDE_LIMIT,
    max: MERCATOR_LATITUDE_LIMIT,
    step: 1,
  },
]

function setLayerCount(count: number | null | undefined) {
  if (count == null || !Number.isInteger(count) || count < 1 || count > MAX_GRID_LAYERS) return
  if (draft.value.shape === 'hexagon') {
    updateHexGrid(draft.value.coarsestSideKm, count)
    return
  }
  const layers = draft.value.layers.slice(0, count)
  while (layers.length < count) {
    const previous = layers.at(-1)
    const step = Math.max(MIN_GRID_STEP_KM, (previous?.stepKm ?? 2) / 2)
    const maxZoom = Math.max(1, (previous?.maxZoomKm || 100) / 5)
    layers.push(createSquareGridLayer(step, 0, maxZoom))
  }
  draft.value.layers = layers
}

function updateHexGrid(coarsestSideKm: number | null | undefined, count: number) {
  const current = draft.value
  if (current.shape !== 'hexagon' || coarsestSideKm == null || !Number.isFinite(coarsestSideKm))
    return

  const previousDefaults = createHexGridLayers(current.coarsestSideKm, current.layers.length)
  current.layers = createHexGridLayers(coarsestSideKm, count).map((preset, index) => {
    const layer = current.layers[index]
    const previous = previousDefaults[index]
    if (!layer || !previous) return preset
    return {
      ...layer,
      minZoomKm: layer.minZoomKm === previous.minZoomKm ? preset.minZoomKm : layer.minZoomKm,
      maxZoomKm: layer.maxZoomKm === previous.maxZoomKm ? preset.maxZoomKm : layer.maxZoomKm,
    }
  })
  current.coarsestSideKm = coarsestSideKm
}

function updateSquareStep(index: number, value: number | null | undefined) {
  if (draft.value.shape !== 'square' || value == null || !Number.isFinite(value)) return
  const layer = draft.value.layers[index]
  if (layer) layer.stepKm = value
}

function layerSizeLabel(index: number) {
  const size = Number(getGridStepKm(draft.value, index).toFixed(3))
  return draft.value.shape === 'hexagon' ? `边长 ${size} km` : `${size} km`
}

function updateLayer(
  layer: GridLayerOptions,
  key: keyof GridLayerOptions,
  value: number | null | undefined,
) {
  if (value != null && Number.isFinite(value)) layer[key] = value
}

function apply(viewIndex?: number) {
  error.value = validateGridOptions(draft.value)
  if (error.value) return

  options.value = copyOptions(draft.value)
  if (viewIndex !== undefined) emit('view-layer', viewIndex)
}

function reset() {
  draft.value = shape.value === 'hexagon' ? defaultHexGridOptions() : defaultSquareGridOptions()
  error.value = ''
}
</script>

<template>
  <FloatingPanel
    title="网格参数"
    side="right"
    icon="layers"
    class="grid-panel"
    @close="$emit('close')"
  >
    <form class="grid-options" novalidate @submit.prevent="apply(newestHexLayer)">
      <div class="grid-shapes" role="group" aria-label="网格形状">
        <ElButton size="small" :aria-pressed="shape === 'square'" @click="shape = 'square'"
          >方形</ElButton
        >
        <ElButton size="small" :aria-pressed="shape === 'hexagon'" @click="shape = 'hexagon'"
          >六边形</ElButton
        >
      </div>
      <div class="grid-fields">
        <label>
          <span>层数</span>
          <ElInputNumber
            :model-value="draft.layers.length"
            :min="1"
            :max="MAX_GRID_LAYERS"
            :precision="0"
            size="small"
            aria-label="网格层数"
            @change="setLayerCount"
          />
        </label>
        <label>
          <span>线宽（px）</span>
          <ElInputNumber
            :model-value="draft.lineWidth"
            :min="0.5"
            :max="5"
            :step="0.25"
            size="small"
            aria-label="网格线宽"
            @change="
              (value) => {
                if (value != null) draft.lineWidth = value
              }
            "
          />
        </label>
        <label>
          <span>网格颜色</span>
          <ElColorPicker
            v-model="draft.color"
            :clearable="false"
            color-format="hex"
            size="small"
            aria-label="网格颜色"
          />
        </label>
        <label v-if="draft.shape === 'hexagon'">
          <span>最粗层边长（km）</span>
          <ElInputNumber
            :model-value="draft.coarsestSideKm"
            :min="minimumHexSideKm(draft.layers.length)"
            :max="MAX_GRID_STEP_KM"
            :step="0.1"
            :controls="false"
            size="small"
            aria-label="最粗层边长（km）"
            @change="(value) => updateHexGrid(value, draft.layers.length)"
          />
        </label>
      </div>
      <p v-if="draft.shape === 'hexagon'">
        放大后显示更细的网格，每级边长为上一层的 1/{{ HEX_GRID_SCALE }}。
      </p>

      <details v-for="(layer, index) in draft.layers" :key="index">
        <summary>第 {{ index + 1 }} 层 · {{ layerSizeLabel(index) }}</summary>
        <div class="grid-fields">
          <label v-if="draft.shape === 'square'">
            <span>间距（km）</span>
            <ElInputNumber
              :model-value="getGridStepKm(draft, index)"
              :min="MIN_GRID_STEP_KM"
              :max="MAX_GRID_STEP_KM"
              :step="0.1"
              :controls="false"
              :value-on-clear="getGridStepKm(draft, index)"
              size="small"
              :aria-label="`第 ${index + 1} 层间距（km）`"
              @change="(value) => updateSquareStep(index, value)"
            />
          </label>
          <label v-for="field in layerFields" :key="field.key">
            <span>{{ field.label }}</span>
            <ElInputNumber
              :model-value="layer[field.key]"
              :min="field.min"
              :max="field.max"
              :step="field.step"
              :controls="false"
              :value-on-clear="layer[field.key]"
              size="small"
              :aria-label="`第 ${index + 1} 层${field.label}`"
              @change="(value) => updateLayer(layer, field.key, value)"
            />
          </label>
        </div>
        <p>最大视距填 0 表示不限。西经界大于东经界时，范围跨越日期变更线。</p>
        <ElButton
          v-if="draft.shape === 'hexagon'"
          class="view-layer-button"
          size="small"
          :disabled="layer.opacity === 0"
          @click="apply(index)"
          >应用并查看第 {{ index + 1 }} 层</ElButton
        >
      </details>

      <p v-if="error" class="grid-error" role="alert">{{ error }}</p>
      <div class="grid-actions">
        <ElButton size="small" @click="reset">恢复默认</ElButton>
        <ElButton type="primary" size="small" native-type="submit">
          {{ newestHexLayer === undefined ? '应用' : `应用并查看第 ${newestHexLayer + 1} 层` }}
        </ElButton>
      </div>
    </form>
  </FloatingPanel>
</template>

<style scoped>
.grid-panel {
  width: min(288px, calc(100vw - 28px));
}

.grid-options {
  display: grid;
  gap: 8px;
  color: #c3d2e8;
  font-size: 12px;
}

.grid-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.grid-shapes {
  display: flex;
}

.grid-shapes .el-button {
  flex: 1;
}

.grid-shapes .el-button[aria-pressed='true'] {
  color: #e7f1ff;
  border-color: #618edc;
  background: #2b4877;
}

.grid-fields label {
  display: grid;
  gap: 4px;
}

.grid-fields :deep(.el-input-number) {
  width: 100%;
}

.grid-options details {
  border-top: 1px solid #52658942;
}

.grid-options summary {
  padding: 6px 0;
  cursor: pointer;
}

.grid-options p {
  margin: 6px 0 0;
  line-height: 1.5;
}

.grid-error {
  color: #f7a5a5;
}

.view-layer-button {
  margin-top: 8px;
}

.grid-actions {
  display: flex;
  justify-content: flex-end;
}
</style>

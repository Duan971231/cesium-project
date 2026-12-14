<script setup lang="ts">
import 'element-plus/es/components/color-picker/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/slider/style/css'

import { ElButton, ElColorPicker, ElSlider } from 'element-plus'

import { ElSelect } from '@/common/elementPlus'
import FloatingPanel from '@/components/FloatingPanel.vue'

import type { VolumetricCloudOptions } from '../options'
import {
  cloudOptionLimits,
  cloudQualityPresets,
  cloudWeatherPresets,
  defaultCloudOptions,
} from '../options'

defineProps<{ suspended: boolean }>()
defineEmits<{ close: [] }>()
const options = defineModel<VolumetricCloudOptions>({ required: true })

type SliderKey = keyof typeof cloudOptionLimits

function matchesPreset(values: (typeof cloudWeatherPresets)[number]['values']) {
  return Object.entries(values).every(([key, value]) => options.value[key as SliderKey] === value)
}

type Slider = {
  key: SliderKey
  label: string
  format: (value: number) => string
  hint?: string
}

const colors = [
  { key: 'dayColor', label: '日间云色' },
  { key: 'nightColor', label: '夜间云色' },
] as const

const sliderGroups: { name: string; open?: boolean; sliders: Slider[]; colors?: typeof colors }[] =
  [
    {
      name: '光照与颜色',
      open: true,
      colors,
      sliders: [
        { key: 'brightness', label: '整体亮度', format: formatMultiplier },
        { key: 'baseLight', label: '云底补光', format: formatPercent, hint: '越高，云底越亮。' },
        {
          key: 'sunlightInfluence',
          label: '日照影响',
          format: formatPercent,
          hint: '设为 0% 时，云层全天使用日间云色。',
        },
        {
          key: 'sunHighlight',
          label: '逆光高光',
          format: formatPercent,
          hint: '朝太阳方向观察时的提亮强度，随日照影响减弱。',
        },
        {
          key: 'shadowStrength',
          label: '地面云影',
          format: formatPercent,
          hint: '均衡和高画质档可用，随日照影响减弱。',
        },
        {
          key: 'aerialPerspective',
          label: '大气透视',
          format: formatPercent,
          hint: '均衡和高画质档可用，控制远处云层的雾化程度。',
        },
      ],
    },
    {
      name: '多层云与风场',
      sliders: [
        { key: 'stratus', label: '低层云', format: formatPercent },
        { key: 'cirrus', label: '高空卷云', format: formatPercent },
        { key: 'turbulence', label: '湍流演化', format: formatPercent },
        {
          key: 'windField',
          label: '风场影响',
          format: formatPercent,
          hint: '设为零使用原有东向平流。云层移速为零时暂停。',
        },
        { key: 'shafts', label: '云隙光束', format: formatPercent },
      ],
    },
    {
      name: '形态与运动',
      sliders: [
        { key: 'coverage', label: '覆盖率', format: formatPercent },
        { key: 'density', label: '密度', format: formatMultiplier },
        { key: 'baseHeight', label: '云底高度', format: formatHeight },
        { key: 'thickness', label: '云层厚度', format: formatHeight },
        { key: 'cloudScale', label: '云团尺度', format: formatMultiplier },
        {
          key: 'detailStrength',
          label: '边缘细节',
          format: formatMultiplier,
          hint: '用于均衡和高画质档的近景。',
        },
        { key: 'windSpeed', label: '云层移速', format: (value) => `${value} m/s` },
      ],
    },
  ]

function formatPercent(value: number) {
  return `${Math.round(value * 100)}%`
}

function formatMultiplier(value: number) {
  return `${value.toFixed(2)}×`
}

function formatHeight(meters: number) {
  return `${(meters / 1000).toFixed(1)} km`
}
</script>

<template>
  <FloatingPanel
    class="cloud-panel"
    title="体积云参数"
    side="right"
    icon="cloud"
    @close="$emit('close')"
  >
    <div class="cloud-controls">
      <p v-if="suspended" role="status">切回 3D 后恢复渲染，可以继续调整参数。</p>
      <div class="weather-presets" role="group" aria-label="天气预设">
        <ElButton
          v-for="preset in cloudWeatherPresets"
          :key="preset.label"
          size="small"
          :aria-pressed="matchesPreset(preset.values)"
          @click="options = { ...options, ...preset.values }"
        >
          {{ preset.label }}
        </ElButton>
      </div>
      <label>
        <span>渲染质量</span>
        <ElSelect
          :model-value="options.quality"
          @change="(quality) => (options = { ...options, quality })"
          :options="
            Object.entries(cloudQualityPresets).map(([value, { label }]) => ({ value, label }))
          "
        />
      </label>
      <details v-for="group in sliderGroups" :key="group.name" :open="group.open">
        <summary>{{ group.name }}</summary>
        <div class="group-controls">
          <label v-if="group.name === '多层云与风场'">
            <span>风场来源</span>
            <ElSelect
              :model-value="options.windSource"
              :options="[
                { label: '动态海洋 · 0.25°', value: 'ocean' },
                { label: '风场动画 · 1°', value: 'gfs' },
              ]"
              @change="(windSource) => (options = { ...options, windSource })"
            />
          </label>
          <label v-for="slider in group.sliders" :key="slider.key" :title="slider.hint">
            <span>
              {{ slider.label }} <output>{{ slider.format(options[slider.key]) }}</output>
            </span>
            <ElSlider
              :show-tooltip="false"
              :model-value="options[slider.key]"
              v-bind="cloudOptionLimits[slider.key]"
              :aria-label="slider.label"
              :aria-description="slider.hint"
              :aria-valuetext="slider.format(options[slider.key])"
              @input="(value) => (options = { ...options, [slider.key]: Number(value) })"
            />
          </label>
          <label v-for="color in group.colors" :key="color.key" class="color-control">
            <span>{{ color.label }}</span>
            <ElColorPicker
              :clearable="false"
              color-format="hex"
              :model-value="options[color.key]"
              @change="
                (value) => {
                  if (value) options = { ...options, [color.key]: value }
                }
              "
            />
          </label>
        </div>
      </details>
      <ElButton class="app-action reset-button" @click="options = { ...defaultCloudOptions }">
        恢复默认
      </ElButton>
    </div>
  </FloatingPanel>
</template>

<style scoped>
.cloud-panel {
  top: 78px;
}

.cloud-panel :deep(.panel-content) {
  max-height: max(100px, calc(100dvh - 245px));
  overflow-x: hidden;
}

.cloud-controls,
.group-controls,
.cloud-controls label {
  grid-template-columns: minmax(0, 1fr);
}

.cloud-controls {
  display: grid;
  gap: 12px;
  padding: 4px 10px;
  color: #dbe5f6;
  font-size: 0.75rem;
}

.cloud-controls label {
  display: grid;
  gap: 5px;
}

.weather-presets {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
}

.weather-presets .el-button {
  margin: 0;
  padding-inline: 2px;
  background: #17243b;
  color: #dbe5f6;
  border-color: #34445e;
}

.weather-presets .el-button:is(:hover, [aria-pressed='true']) {
  color: #fff;
  background: #24578b;
  border-color: #69b4ff;
}

.cloud-controls label > span {
  display: flex;
  justify-content: space-between;
  gap: 4px;
}

.cloud-controls output {
  color: #a8cfff;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.cloud-controls details {
  border-top: 1px solid #34445e;
}

.cloud-controls summary {
  padding-block: 8px 2px;
  color: #b8d4ff;
  cursor: pointer;
  font-weight: 600;
}

.group-controls {
  display: grid;
  gap: 10px;
  margin-top: 9px;
}

.cloud-controls .color-control {
  grid-template-columns: 1fr auto;
  align-items: center;
}

.reset-button {
  width: 100%;
  min-width: 0;
  border: 1px solid #34445e;
  border-radius: 6px;
  padding: 6px;
  background: #17243b;
  color: inherit;
  font: inherit;
}

.reset-button:hover {
  background: #253654;
}

.cloud-controls p {
  margin: 0;
  color: #aabbd4;
  line-height: 1.5;
}

@media (max-width: 580px) {
  .cloud-panel {
    top: 64px;
  }
}
</style>

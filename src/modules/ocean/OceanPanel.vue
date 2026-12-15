<script setup lang="ts">
import 'element-plus/es/components/color-picker/style/css'
import 'element-plus/es/components/slider/style/css'

import { ElButton, ElColorPicker, ElSlider, ElSwitch } from 'element-plus'

import FloatingPanel from '@/components/FloatingPanel.vue'

import { defaults, waveDefaults } from './useOcean'
const options = defineModel<typeof defaults>('options', { required: true })
defineProps<{ waves: boolean; flat: boolean; waveStatus: string }>()
defineEmits<{ close: []; preview: [] }>()
const nearRows = [
  ['nearDetail', '近景强度 %', 0, 180],
  ['irregularity', '不规则度 %', 0, 100],
  ['micro', '微波纹 %', 0, 100],
  ['reflection', '天空反光 %', 0, 100],
  ['farSmooth', '远处平滑 %', 0, 100],
] as const
const waveRows = [
  ['heightCm', '目标波高 cm', 10, 800],
  ['wavelength', '主波长 m', 12, 160],
  ['steepness', '陡峭度 %', 0, 100],
  ['layers', '波浪层数', 1, 6],
  ['variation', '不规则度 %', 0, 100],
  ['threshold', '白沫阈值 %', 10, 95],
  ['whitecaps', '浪峰白沫 %', 0, 100],
  ['grid', '网格精度', 0, 2],
] as const
const groups = [
  [
    '水色',
    [
      ['opacity', '水面覆盖 %', 0, 100],
      ['depth', '深水阈值 m', 50, 11000],
    ],
  ],
  [
    '波纹',
    [
      ['strength', '强度', 0, 200],
      ['size', '大小', 20, 300],
      ['density', '细纹密度', 5, 30],
      ['speed', '速度', 0, 300],
      ['direction', '方向 °', 0, 360],
    ],
  ],
  [
    '光照与岸线',
    [
      ['brightness', '高光强度', 0, 200],
      ['gloss', '高光集中度', 5, 200],
      ['fresnel', '掠射反光', 0, 100],
      ['foamGain', '岸边泡沫', 0, 100],
      ['foamWidth', '泡沫宽度 m', 1, 150],
      ['smoothing', '岸线平滑 px', 1, 10],
      ['shallows', '浅滩宽度 m', 10, 1000],
      ['transparency', '近岸透明度 %', 0, 100],
      ['coastQuality', '岸线细节', 0, 2],
    ],
  ],
  [
    '风场与质量',
    [
      ['windGain', '风速影响', 0, 250],
      ['quality', '渲染质量', 0, 2],
    ],
  ],
] as const
</script>
<template>
  <FloatingPanel
    class="ocean-panel"
    :title="waves ? '三维海浪参数' : '动态水域参数'"
    side="right"
    icon="globe"
    @close="$emit('close')"
  >
    <div class="controls">
      <div v-if="waves">
        <ElButton :disabled="flat" @click="$emit('preview')">前往海浪预览</ElButton>
        <p role="status">{{ waveStatus || '正在准备水面…' }}</p>
        <strong>近景海浪</strong>
        <div v-for="[key, label, min, max] in waveRows" :key="key">
          <label
            >{{ label
            }}<output>{{
              key === 'grid' ? ['低', '中', '高'][options.grid] : options[key]
            }}</output></label
          >
          <ElSlider
            v-model="options[key]"
            :aria-label="label"
            :min="min"
            :max="max"
            :disabled="flat"
          />
        </div>
      </div>
      <div v-else>
        <ElButton v-if="!flat" @click="$emit('preview')">前往低空预览</ElButton>
        <label>近景增强<ElSwitch v-model="options.enhance" /></label>
        <small>随视距平滑过渡，高空保留原效果。二维按视野宽度切换。</small>
        <div v-for="[key, label, min, max] in nearRows" :key="key">
          <label
            >{{ label }}<output>{{ options[key] }}</output></label
          >
          <ElSlider
            v-model="options[key]"
            :aria-label="label"
            :min="min"
            :max="max"
            :disabled="!options.enhance || (key === 'micro' && !options.quality)"
          />
        </div>
      </div>
      <div v-for="[title, rows] in groups" :key="title">
        <strong>{{ title }}</strong>
        <template v-if="title === '水色'">
          <label
            >浅水颜色<ElColorPicker
              v-model="options.shallow"
              :show-alpha="false"
              :clearable="false"
          /></label>
          <label>深水颜色<ElColorPicker v-model="options.deep" :clearable="false" /></label>
        </template>
        <label v-if="title === '波纹'">暂停动画<ElSwitch v-model="options.paused" /></label>
        <template v-if="title === '光照与岸线'">
          <label>阳光高光<ElSwitch v-model="options.highlight" /></label>
          <label>岸边泡沫<ElSwitch v-model="options.foam" /></label>
        </template>
        <template v-if="title === '风场与质量'">
          <label>使用全球风场<ElSwitch v-model="options.wind" /></label>
          <small v-if="options.wind">GFS · 2026-12-08 18 UTC · 10 米风场</small>
        </template>
        <div v-for="[key, label, min, max] in rows" :key="key">
          <label
            >{{ label
            }}<output>{{
              key === 'quality' || key === 'coastQuality'
                ? ['低', '中', '高'][options[key]]
                : options[key]
            }}</output></label
          >
          <ElSlider
            v-model="options[key]"
            :aria-label="label"
            :min="min"
            :max="max"
            :disabled="
              (key === 'direction' && options.wind) ||
              (key === 'windGain' && !options.wind) ||
              ((key === 'foamGain' || key === 'foamWidth') && !options.foam) ||
              (['brightness', 'gloss'].includes(key) && !options.highlight) ||
              (key === 'density' && !options.quality)
            "
          />
        </div>
      </div>
      <ElButton @click="Object.assign(options, waves ? waveDefaults : defaults)"
        >恢复默认设置</ElButton
      >
      <small>海深 GEBCO 2026 · 岸线 GSHHG 2.3.7 · 风场 NOAA GFS</small>
    </div>
  </FloatingPanel>
</template>
<style scoped>
.ocean-panel {
  top: 78px;
}
@media (min-width: 581px) {
  .ocean-panel {
    width: min(288px, 42vw);
  }
}
.controls {
  display: grid;
  gap: 16px;
  padding: 6px 10px 12px;
  color: #deebff;
  font-size: 13px;
}
strong {
  display: block;
  color: #90cfff;
  margin-bottom: 8px;
}
label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 26px;
}
output,
small {
  color: #a9c6e8;
}
</style>

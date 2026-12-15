<script setup lang="ts">
import 'element-plus/es/components/color-picker/style/css'
import 'element-plus/es/components/slider/style/css'

import { ElButton, ElColorPicker, ElSlider, ElSwitch } from 'element-plus'
import { computed } from 'vue'

import { ElSelect } from '@/common/elementPlus'

import {
  defaultDensity,
  defaultOptions,
  palettes,
  particleCounts,
  trailLengths,
  type WindOptions,
} from './options'

const options = defineModel<WindOptions>({ required: true })
const props = defineProps<{
  colors: string[]
  maxSpeed: number
  fps: number
  p95: number
  time: string
}>()
const counts = particleCounts.map((value) => ({
  value,
  label: value.toLocaleString('zh-CN') + (value === defaultDensity ? '（默认）' : ''),
}))
const lengths = trailLengths.map((value) => ({ value, label: value + ' 个采样点' }))
const schemes = [...Object.keys(palettes), '自定义'].map((value) => ({ value, label: value }))
const gradient = computed(() => 'linear-gradient(90deg,' + props.colors.join(',') + ')')
const appearance = [
  ['width', '线宽', 0.5, 6, 0.1, ' px'],
  ['opacity', '不透明度', 0, 100, 1, '%'],
  ['height', '显示高度', 0, 10000, 100, ' m'],
] as const
const rates = [
  ['dropRate', '粒子重置率', 0.02],
  ['dropRateBump', '低速附加重置率', 0.01],
] as const
const ranges = [
  ['domain', '着色范围'],
  ['displayRange', '显示范围'],
] as const

function updateRange(key: 'domain' | 'displayRange', value: number | number[]) {
  if (!Array.isArray(value)) return
  const [low, high] = value
  if (low === undefined || high === undefined || low < 0 || high > props.maxSpeed) return
  options.value[key] = low === high ? [Math.max(0, low - 1), Math.max(1, high)] : [low, high]
}
</script>

<template>
  <div class="controls">
    <div class="row">
      <strong>GPU 风场</strong>
      <ElSwitch
        v-model="options.playing"
        aria-label="播放动画"
        active-text="播放"
        inactive-text="暂停"
        size="small"
      />
    </div>
    <label
      >粒子数量
      <ElSelect
        v-model="options.density"
        :options="counts"
        :disabled="!options.playing"
        aria-label="粒子数量"
      />
    </label>
    <p v-if="!options.playing">恢复播放后可调整粒子数量和拖尾长度。</p>
    <p v-else-if="options.density >= 65536">
      高粒子数量会增加 GPU 负载，卡顿时请减少粒子或缩短拖尾。
    </p>
    <label>
      <span class="row"
        >动画速度 <output>{{ options.speed.toFixed(1) }}×</output></span
      >
      <ElSlider v-model="options.speed" :show-tooltip="false" :min="0.1" :max="5" :step="0.1" />
    </label>
    <label
      >风场配色
      <ElSelect v-model="options.palette" :options="schemes" aria-label="风场配色" />
    </label>
    <div v-if="options.palette === '自定义'" class="row">
      <ElColorPicker
        v-for="(color, i) in options.custom"
        :key="i"
        :model-value="color"
        @update:model-value="
          (value) => {
            if (value) options.custom[i] = value
          }
        "
        :clearable="false"
        color-format="hex"
        size="small"
        :aria-label="'色标颜色 ' + (i + 1)"
      />
    </div>
    <div>
      <div class="gradient" :style="{ background: gradient }"></div>
      <div class="row">
        <span>{{ options.domain[0] }}</span
        >风速 m/s<span>{{ options.domain[1] }}</span>
      </div>
    </div>
    <details open>
      <summary>轨迹外观</summary>
      <label
        >拖尾长度
        <ElSelect
          v-model="options.history"
          :options="lengths"
          :disabled="!options.playing"
          aria-label="拖尾长度"
        />
      </label>
      <label v-for="[key, title, min, max, step, unit] in appearance" :key="key">
        <span class="row"
          >{{ title }}<output>{{ options[key] }}{{ unit }}</output></span
        >
        <ElSlider v-model="options[key]" :min="min" :max="max" :step="step" :show-tooltip="false" />
      </label>
    </details>
    <details>
      <summary>风速范围与粒子重置</summary>
      <label v-for="[key, title] in ranges" :key="key">
        <span class="row"
          >{{ title }}<output>{{ options[key].join(' – ') }} m/s</output></span
        >
        <ElSlider
          range
          :model-value="options[key]"
          :max="maxSpeed"
          :show-tooltip="false"
          @update:model-value="updateRange(key, $event)"
        />
      </label>
      <label v-for="[key, title, max] in rates" :key="key">
        <span class="row"
          >{{ title }}<output>{{ options[key].toFixed(4) }}</output></span
        >
        <ElSlider v-model="options[key]" :max="max" :step="0.0005" :show-tooltip="false" />
      </label>
    </details>
    <ElButton size="small" @click="options = defaultOptions(maxSpeed)">恢复默认</ElButton>
    <p v-if="fps">页面 {{ fps }} fps · P95 {{ p95 }} ms</p>
    <p>
      GFS · 近地面 10 m · 1° 网格<br />{{ time
      }}<br />本地快照，动画已加速。显示高度仅影响绘制位置。
    </p>
  </div>
</template>

<style scoped>
.controls {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
  margin: 4px 8px 12px;
  color: #b9cae2;
  font-size: 12px;
}
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
}
label {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 4px;
}
summary,
strong,
output {
  color: #e5f3ff;
}
details {
  border-top: 1px solid #ffffff24;
  padding-top: 10px;
}
summary {
  cursor: pointer;
}
details label {
  margin-top: 9px;
}
p {
  margin: 0;
  line-height: 1.6;
  color: #aabbd4;
}
.gradient {
  height: 8px;
  border-radius: 4px;
  margin-bottom: 5px;
}
</style>

<script setup lang="ts">
import 'element-plus/es/components/slider/style/css'

import { ElButton, ElSlider, ElSwitch } from 'element-plus'

import FloatingPanel from '@/components/FloatingPanel.vue'

import { type AtmosphereOptions, defaults } from './createAtmosphere'
import { type Environment, environments } from './environment'

const options = defineModel<AtmosphereOptions>({ required: true })
const physical = defineModel<boolean>('physical', { required: true })
defineProps<{ suspended: boolean }>()
defineEmits<{ close: []; preset: [value: Environment] }>()
const controls = [
  { key: 'density', label: '大气密度', min: 0.1, max: 2 },
  { key: 'haze', label: '气溶胶浓度', min: 0, max: 3 },
  { key: 'aerial', label: '地表大气透视', min: 0, max: 1 },
  { key: 'exposure', label: '散射亮度', min: 0.1, max: 2 },
  { key: 'multiple', label: '多重散射', min: 0, max: 2 },
  { key: 'stars', label: '星空亮度', min: 0, max: 3 },
  { key: 'flare', label: '镜头光晕', min: 0, max: 1 },
  { key: 'gain', label: '画面曝光', min: 0.1, max: 2 },
  { key: 'saturation', label: '色彩饱和度', min: 0, max: 2 },
  { key: 'dither', label: '静态抖动', min: 0, max: 1 },
] as const
</script>
<template>
  <FloatingPanel
    class="air-panel"
    side="right"
    title="大气参数"
    icon="globe"
    @close="$emit('close')"
  >
    <div class="controls">
      <label>物理大气<ElSwitch v-model="physical" aria-label="物理大气" /></label>
      <p v-if="!physical">当前使用默认大气。开启物理大气可调整天空散射和远景能见度。</p>
      <template v-else>
        <p v-if="suspended">切回 3D 后恢复物理大气。</p>
        <p>环境预设同步调整已开启的体积云和水域。</p>
        <div class="presets">
          <ElButton
            v-for="item in environments"
            :key="item.label"
            size="small"
            @click="$emit('preset', item)"
            >{{ item.label }}</ElButton
          >
        </div>
        <label>
          HYG 星表
          <ElSwitch
            aria-label="HYG 星表"
            :model-value="options.catalog === 1"
            @change="(v) => (options = { ...options, catalog: v ? 1 : 0 })"
          />
        </label>
        <p v-if="options.catalog">HYG 4.1 · David Nash · CC BY-SA 4.0</p>
        <div v-for="control in controls" :key="control.key">
          <label
            >{{ control.label
            }}<output>{{ Math.round(options[control.key] * 100) }}%</output></label
          >
          <ElSlider
            :model-value="options[control.key]"
            :min="control.min"
            :max="control.max"
            :step="0.01"
            :show-tooltip="false"
            :aria-label="control.label"
            @input="(v) => (options = { ...options, [control.key]: Number(v) })"
          />
        </div>
        <ElButton size="small" @click="options = { ...defaults }">恢复大气默认参数</ElButton>
      </template>
    </div>
  </FloatingPanel>
</template>
<style scoped>
.air-panel {
  top: 84px;
}
.presets {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}
.presets :deep(.el-button) {
  margin: 0;
  flex: 1;
  padding-inline: 5px;
}
.controls {
  display: grid;
  gap: 9px;
  padding: 4px 10px;
  color: #dbe5f6;
  font-size: 12px;
}
label {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
p {
  margin: 0;
  line-height: 1.6;
  color: #adc5e0;
}
output {
  color: #98ceff;
  font-variant-numeric: tabular-nums;
}
</style>

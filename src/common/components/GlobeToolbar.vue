<script setup lang="ts">
import 'element-plus/es/components/tooltip/style/css'

import { ElButton, ElTooltip } from 'element-plus'
import { ref, useId } from 'vue'

import AppIcon from '@/components/AppIcon.vue'

const tools = [
  { key: 'layers', icon: 'layers', label: '图层' },
  { key: 'experiments', icon: 'lab', label: '实验功能' },
  { key: 'plot', icon: 'draw', label: '标绘' },
  { key: 'vector', icon: 'vector', label: '矢量' },
  { key: 'demos', icon: 'globe', label: '示例' },
  { key: 'screenshot', icon: 'camera', label: '截图' },
  { key: 'settings', icon: 'tools', label: '工具栏设置' },
] as const

type Tool = (typeof tools)[number]['key']
const props = defineProps<{ active: Record<Tool, boolean> }>()
defineEmits<{ toggle: [tool: Tool] }>()
const expanded = ref(props.active.vector || props.active.demos)
const actionsId = useId()
</script>

<template>
  <section class="globe-toolbar" aria-label="地图工具">
    <div
      :id="actionsId"
      class="action-strip"
      :class="{ expanded }"
      :inert="!expanded"
      :aria-hidden="!expanded"
      :style="{ '--count': tools.length }"
    >
      <div class="actions">
        <ElTooltip
          v-for="tool in tools"
          :key="tool.key"
          :content="tool.label"
          placement="bottom"
          :show-after="150"
          :hide-after="0"
        >
          <ElButton
            class="app-action action"
            :aria-label="tool.label"
            :aria-pressed="tool.key !== 'screenshot' ? active[tool.key] : undefined"
            @click="$emit('toggle', tool.key)"
          >
            <AppIcon :name="tool.icon" />
          </ElButton>
        </ElTooltip>
      </div>
    </div>
    <ElTooltip content="工具栏" placement="bottom" :show-after="150" :hide-after="0">
      <ElButton
        class="app-action action launcher"
        aria-label="工具栏"
        :aria-controls="actionsId"
        :aria-pressed="expanded"
        @click="expanded = !expanded"
      >
        <AppIcon name="toolbar" />
      </ElButton>
    </ElTooltip>
  </section>
</template>

<style scoped>
.globe-toolbar {
  --action-size: 38px;
  position: absolute;
  z-index: 4;
  top: 14px;
  right: 22px;
  display: flex;
  padding: 4px;
  border: 1px solid #34486a;
  border-radius: 13px;
  background: #111c30fa;
  box-shadow: 0 6px 20px #01040c55;
}

.action-strip {
  width: 0;
  overflow: hidden;
  opacity: 0;
  transition:
    width 240ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 140ms ease;
}

.action-strip.expanded {
  width: calc(var(--count) * (var(--action-size) + 2px) + 7px);
  opacity: 1;
}

.actions {
  display: flex;
  width: max-content;
  gap: 2px;
  padding-right: 4px;
  border-right: 1px solid #34486a;
}

.action {
  width: var(--action-size);
  height: 38px;
  border-radius: 8px;
  color: #c5d8f4;
}

.action svg {
  width: 19px;
}

.action:hover {
  background: #263c5e;
}

.action[aria-pressed='true'] {
  color: #a8d5ff;
  background: #204675;
  box-shadow: inset 0 0 0 1px #4676ac;
}

.launcher svg {
  width: 21px;
}

@media (max-width: 580px) {
  .globe-toolbar {
    --action-size: min(33px, calc((100vw - 98px) / 8));
    right: 10px;
  }
  .action {
    height: 34px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .action-strip {
    transition: none;
  }
}
</style>

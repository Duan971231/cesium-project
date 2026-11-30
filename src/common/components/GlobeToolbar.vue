<script setup lang="ts">
import { ref, useId } from 'vue'

import AppIcon from '@/components/AppIcon.vue'

type ToolPanel = 'plot' | 'vector' | 'demos'
const props = defineProps<{ plotActive?: boolean; initialPanel?: 'vector' | 'demos' | undefined }>()
const slots = defineSlots<{
  launcher?: () => unknown
  plot?: (props: { suspended: boolean }) => unknown
  vector?: () => unknown
  demos?: () => unknown
}>()
const emit = defineEmits<{ screenshot: [] }>()

const expanded = defineModel<boolean>('expanded', { required: true })
const activePanel = ref<ToolPanel | null>(props.initialPanel ?? null)
const actionsId = useId()
const plotId = useId()
const vectorId = useId()
const demosId = useId()

function toggleToolbar() {
  expanded.value = !expanded.value
  if (!expanded.value && activePanel.value !== 'plot') activePanel.value = null
}

function togglePanel(panel: ToolPanel) {
  activePanel.value = activePanel.value === panel ? null : panel
}
</script>

<template>
  <section class="globe-toolbar" aria-label="地图工具">
    <slot name="launcher" />
    <button
      class="tool-launcher"
      type="button"
      :aria-expanded="expanded"
      :aria-controls="actionsId"
      @click="toggleToolbar"
    >
      <AppIcon name="tools" />
      工具
    </button>

    <Transition name="slide-left">
      <div v-show="expanded" :id="actionsId" class="tool-actions">
        <button
          class="tool-action"
          type="button"
          :aria-expanded="activePanel === 'plot'"
          :aria-controls="plotId"
          @click="togglePanel('plot')"
        >
          <AppIcon name="draw" />
          标绘
        </button>
        <button
          v-if="slots.vector"
          class="tool-action"
          type="button"
          :aria-expanded="activePanel === 'vector'"
          :aria-controls="vectorId"
          :disabled="plotActive"
          :title="plotActive ? '结束当前标绘操作后可打开矢量图层' : undefined"
          @click="togglePanel('vector')"
        >
          <AppIcon name="layers" />
          矢量
        </button>
        <button
          v-if="slots.demos"
          class="tool-action"
          type="button"
          :aria-expanded="activePanel === 'demos'"
          :aria-controls="demosId"
          :disabled="plotActive"
          :title="plotActive ? '结束当前标绘操作后可打开示例' : undefined"
          @click="togglePanel('demos')"
        >
          <AppIcon name="globe" />
          示例
        </button>
        <button
          class="tool-action"
          type="button"
          title="截取当前网页，包含工具栏、面板和地图"
          @click="emit('screenshot')"
        >
          <AppIcon name="camera" />
          截图
        </button>
      </div>
    </Transition>

    <div v-show="expanded && activePanel === 'plot'" :id="plotId" class="tool-panel">
      <slot name="plot" :suspended="activePanel === 'vector' || activePanel === 'demos'" />
    </div>
    <div v-show="expanded && activePanel === 'vector'" :id="vectorId" class="tool-panel">
      <slot v-if="expanded && activePanel === 'vector'" name="vector" />
    </div>
    <div v-show="expanded && activePanel === 'demos'" :id="demosId" class="tool-panel demos-panel">
      <slot v-if="expanded && activePanel === 'demos'" name="demos" />
    </div>
  </section>
</template>

<style scoped>
.globe-toolbar {
  --toolbar-border: #34486a;
  position: absolute;
  z-index: 3;
  top: 14px;
  left: 50%;
  display: flex;
  gap: 4px;
  padding: 4px;
  border: 1px solid #34486a;
  border-radius: 14px;
  background: #111c30f5;
  box-shadow: 0 4px 18px #01040c44;
  transform: translateX(-50%);
}

.tool-actions,
.tool-panel {
  border: 1px solid var(--toolbar-border);
  border-radius: 10px;
  background: #111c30f5;
  box-shadow: 0 8px 24px #01040c55;
}

.tool-launcher,
.tool-action {
  display: inline-flex;
  min-height: 42px;
  align-items: center;
  justify-content: center;
  gap: 7px;
  padding: 0 13px;
  color: #e4efff;
  font-size: 0.875rem;
  white-space: nowrap;
}

.tool-launcher {
  border-radius: 9px;
}

.tool-actions {
  position: absolute;
  top: calc(100% + 8px);
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  overflow: hidden;
}

.tool-action + .tool-action {
  border-left: 1px solid var(--toolbar-border);
}

.tool-action:disabled {
  color: #9aa9c1;
}

.tool-launcher:hover,
.tool-action:enabled:hover,
button[aria-expanded='true'] {
  background: #263c5e;
}

.tool-launcher svg,
.tool-action svg {
  width: 17px;
  color: #96c0ff;
}

.tool-action:disabled svg {
  color: inherit;
}

.tool-action:focus-visible {
  outline-offset: -3px;
}

.tool-panel {
  position: absolute;
  top: calc(100% + 60px);
  left: 50%;
  transform: translateX(-50%);
  width: min(300px, calc(100vw - 20px));
  max-height: max(160px, calc(100dvh - 192px));
  overflow-y: auto;
  scrollbar-width: thin;
}

.demos-panel {
  width: min(460px, calc(100vw - 20px));
  overflow: hidden;
}

.slide-left-enter-active,
.slide-left-leave-active {
  transition:
    clip-path 200ms ease,
    opacity 200ms ease,
    transform 200ms ease;
  clip-path: inset(0);
}

.slide-left-enter-from,
.slide-left-leave-to {
  clip-path: inset(0 0 0 100%);
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .slide-left-enter-active,
  .slide-left-leave-active {
    transition: none;
  }
}

@media (max-width: 580px) {
  .globe-toolbar {
    top: 12px;
  }

  .tool-action {
    gap: 4px;
    padding-inline: 7px;
    font-size: 0.75rem;
  }

  .tool-action svg {
    width: 14px;
  }
}
</style>

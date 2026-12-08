<script setup lang="ts">
import type { Viewer } from 'cesium'
import { computed, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue'

import AppIcon from '@/components/AppIcon.vue'
import { usePanelDrag } from '@/composables/usePanelDrag'

const props = defineProps<{ viewer: Viewer; pageInterval: number }>()
const panel = useTemplateRef('panel')
const sceneInterval = ref<number>()
const interval = computed(() => sceneInterval.value ?? props.pageInterval)
const source = computed(() => {
  if (sceneInterval.value) return 'Cesium 场景连续渲染的平均帧率和帧间隔'
  return props.pageInterval ? '风场动画运行中的页面帧率和帧间隔' : '当前没有连续渲染'
})
const storageKey = 'shanhai.fps.position'
let position: { x: number; y: number } | undefined

watch(
  () => props.viewer,
  (viewer, _, cleanup) => {
    sceneInterval.value = undefined
    if (viewer.isDestroyed()) return
    const scene = viewer.scene
    let previous = 0
    let elapsed = 0
    let frames = 0

    // A skipped render in requestRenderMode ends the current run of consecutive frames.
    let rendered = false
    const removeUpdate = scene.postUpdate.addEventListener(() => {
      if (!rendered && scene.requestRenderMode) previous = 0
      rendered = false
    })
    const removeRender = scene.postRender.addEventListener(() => {
      const now = performance.now()
      if (previous && !document.hidden) {
        elapsed += now - previous
        frames++
      }
      previous = now
      rendered = true
    })
    const timer = window.setInterval(() => {
      sceneInterval.value = frames && elapsed > 0 ? elapsed / frames : undefined
      frames = elapsed = 0
    }, 500)
    cleanup(() => {
      removeUpdate()
      removeRender()
      window.clearInterval(timer)
    })
  },
  { immediate: true },
)

function bounds() {
  const element = panel.value
  const parent = element?.parentElement
  if (!element || !parent) return
  return {
    x: Math.max(0, parent.clientWidth - element.offsetWidth),
    y: Math.max(0, parent.clientHeight - element.offsetHeight),
  }
}

function place() {
  const size = bounds()
  if (!position || !size || !panel.value) return
  panel.value.style.left = Math.round(position.x * size.x) + 'px'
  panel.value.style.top = Math.round(position.y * size.y) + 'px'
  panel.value.style.bottom = 'auto'
}

const clamp = (value: number) => Math.max(0, Math.min(1, value))
const { startDrag, moveDrag, endDrag } = usePanelDrag(
  () => (panel.value ? { x: panel.value.offsetLeft, y: panel.value.offsetTop } : undefined),
  (x, y) => {
    const size = bounds()
    if (!size) return
    position = { x: clamp(x / (size.x || 1)), y: clamp(y / (size.y || 1)) }
    place()
  },
)

function savePosition(event: PointerEvent) {
  endDrag(event)
  if (!position) return
  try {
    localStorage.setItem(storageKey, JSON.stringify(position))
  } catch {
    // Dragging still works when browser storage is unavailable.
  }
}

onMounted(() => {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y)) {
      position = { x: clamp(saved.x), y: clamp(saved.y) }
      place()
    }
  } catch {
    // Keep the default position for invalid or inaccessible settings.
  }
  window.addEventListener('resize', place)
})
onUnmounted(() => window.removeEventListener('resize', place))
</script>

<template>
  <div
    ref="panel"
    class="frame-rate"
    role="group"
    aria-label="场景帧率"
    :title="`拖动调整位置 · ${source}`"
    @pointerdown="startDrag"
    @pointermove="moveDrag"
    @lostpointercapture="savePosition"
  >
    <AppIcon name="grip" />
    <template v-if="interval">
      <strong :class="interval <= 20 ? 'fast' : interval <= 1000 / 30 ? 'medium' : 'slow'">
        {{ Math.round(1000 / interval) }}
      </strong>
      FPS <span>{{ interval.toFixed(1) }} ms</span>
    </template>
    <template v-else>FPS <span>空闲</span></template>
  </div>
</template>

<style scoped>
.frame-rate {
  position: absolute;
  z-index: 4;
  bottom: 76px;
  left: 12px;
  display: flex;
  align-items: center;
  gap: 5px;
  width: 168px;
  height: 34px;
  padding: 0 10px 0 6px;
  border: 1px solid #34486a;
  border-radius: 9px;
  background: #111a2bf2;
  box-shadow: 0 4px 14px #01040c40;
  color: #d7e4fa;
  font: 0.75rem var(--mono);
  cursor: grab;
  touch-action: none;
  user-select: none;
}
.frame-rate:active {
  cursor: grabbing;
}
svg {
  width: 15px;
  color: #849bbd;
}
span {
  margin-left: auto;
  color: #aabbd4;
}
strong {
  font-size: 0.95rem;
}
.fast {
  color: #67e3ae;
}
.medium {
  color: #ffd078;
}
.slow {
  color: #ff8590;
}
</style>

<script setup lang="ts">
import 'element-plus/es/components/select/style/css'

import { Color, Rectangle, type Viewer } from 'cesium'
import { ElButton } from 'element-plus'
import { computed, ref, shallowRef, watch } from 'vue'

import { ElSelect } from '@/common/elementPlus'
import AppIcon from '@/components/AppIcon.vue'
import { usePanelDrag } from '@/composables/usePanelDrag'

import { addGeoJsonLayer } from '../addGeoJsonLayer'
import { createFeaturePopup, type FeaturePopupSelection } from '../createFeaturePopup'

const props = defineProps<{ viewer: Viewer | null }>()

const samples = {
  hubei: {
    label: '湖北行政区',
    path: 'reference/geojson/geojson_mian.json',
    extent: Rectangle.fromDegrees(108, 28.7, 116.5, 33.6),
    fill: Color.PINK.withAlpha(0.6),
  },
  park: {
    label: '示例园区',
    path: 'geojson/park.geojson',
    extent: Rectangle.fromDegrees(120.085, 30.209, 120.155, 30.263),
    fill: Color.fromCssColorString('#3bb1a5').withAlpha(0.5),
  },
}
const sample = ref<keyof typeof samples>('hubei')
const layer = shallowRef<Awaited<ReturnType<typeof addGeoJsonLayer>>>()
const selected = shallowRef<FeaturePopupSelection | null>(null)
const status = ref<'waiting' | 'loading' | 'ready' | 'error'>('waiting')
const visible = ref(true)
const retry = ref(0)
let popup: ReturnType<typeof createFeaturePopup> | undefined

const featurePanel = ref<HTMLElement | null>(null)
const popupPosition = ref<{ x: number; y: number }>()
watch(selected, () => {
  popupPosition.value = undefined
})
const { startDrag, moveDrag, endDrag } = usePanelDrag(
  () => {
    const panel = featurePanel.value
    return panel ? { x: panel.offsetLeft - 12, y: panel.offsetTop - 12 } : undefined
  },
  (x, y) => {
    popupPosition.value = { x, y }
  },
)

const properties = computed(() => {
  const viewer = props.viewer
  const entity = selected.value?.entity
  if (!viewer || !entity?.properties) return []
  const values = entity.properties.getValue(viewer.clock.currentTime) as Record<string, unknown>
  return Object.entries(values)
    .filter(([key]) => key.toLowerCase() !== 'name')
    .map(([key, value]) => ({
      key,
      value:
        value == null ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value),
    }))
})

function locateSample() {
  const viewer = props.viewer
  if (!viewer || viewer.isDestroyed()) return
  popup?.clear()
  viewer.camera.setView({ destination: samples[sample.value].extent })
  viewer.scene.requestRender()
}

function toggleLayer() {
  if (!layer.value) return
  visible.value = !visible.value
  layer.value.setVisible(visible.value)
  if (!visible.value) popup?.clear()
}

watch(
  [() => props.viewer, retry, sample],
  async ([viewer, , key], _, onCleanup) => {
    if (!viewer) {
      status.value = 'waiting'
      return
    }

    const controller = new AbortController()
    const { signal } = controller
    onCleanup(() => {
      controller.abort()
      popup?.destroy()
      popup = undefined
      selected.value = null
      layer.value?.destroy()
      layer.value = undefined
    })

    status.value = 'loading'
    visible.value = true
    try {
      const definition = samples[key]
      const loadedLayer = await addGeoJsonLayer(viewer, {
        source: `${import.meta.env.BASE_URL}demos/${definition.path}`,
        signal,
        clampToGround: true,
        markerSize: 30,
        markerColor: Color.fromCssColorString('#64c7f7'),
        stroke: Color.fromCssColorString('#79dcc7'),
        strokeWidth: 4,
        fill: definition.fill,
      })
      if (signal.aborted) {
        loadedLayer.destroy()
        return
      }
      layer.value = loadedLayer
      popup = createFeaturePopup(viewer.scene, {
        accepts: (entity) => visible.value && loadedLayer.contains(entity),
        onChange: (feature) => (selected.value = feature),
      })
      locateSample()
      status.value = 'ready'
    } catch {
      if (signal.aborted) return
      popup?.destroy()
      popup = undefined
      layer.value?.destroy()
      layer.value = undefined
      status.value = 'error'
    }
  },
  { immediate: true },
)
</script>

<template>
  <section class="vector-panel" aria-label="GeoJSON 矢量图层">
    <label class="sample-selector">
      数据集
      <ElSelect
        v-model="sample"
        :options="Object.entries(samples).map(([value, { label }]) => ({ value, label }))"
      />
    </label>
    <p v-if="status === 'waiting'" role="status">等待地球就绪…</p>
    <p v-else-if="status === 'loading'" role="status">正在加载{{ samples[sample].label }}…</p>
    <template v-else-if="status === 'error'">
      <p role="status">{{ samples[sample].label }}加载失败。</p>
      <ElButton class="app-action" @click="retry++">重试</ElButton>
    </template>
    <template v-else>
      <p>{{ layer?.dataSource.entities.values.length }} 个图形</p>
      <div class="layer-actions">
        <ElButton class="app-action" role="switch" :aria-checked="visible" @click="toggleLayer">
          显示图层
        </ElButton>
        <ElButton class="app-action" @click="locateSample">定位</ElButton>
      </div>
      <p v-if="visible">点击地图上的点、线或面查看属性。</p>
    </template>
  </section>

  <Teleport v-if="viewer && selected" :to="viewer.container">
    <aside
      ref="featurePanel"
      class="feature-popup"
      aria-label="要素属性"
      :style="{
        '--click-x': `${popupPosition?.x ?? selected.position.x}px`,
        '--click-y': `${popupPosition?.y ?? selected.position.y}px`,
      }"
      @keydown.esc.stop="popup?.clear()"
    >
      <header>
        <h3
          title="拖动要素属性"
          @pointerdown="startDrag"
          @pointermove="moveDrag"
          @lostpointercapture="endDrag"
        >
          {{ selected.entity.name || '要素属性' }}
        </h3>
        <ElButton
          class="app-action close-feature"
          title="关闭要素属性"
          aria-label="关闭要素属性"
          @click="popup?.clear()"
          ><AppIcon name="close"
        /></ElButton>
      </header>
      <dl v-if="properties.length">
        <template v-for="property in properties" :key="property.key">
          <dt>{{ property.key }}</dt>
          <dd>{{ property.value }}</dd>
        </template>
      </dl>
      <p v-else>此要素没有附加属性。</p>
    </aside>
  </Teleport>
</template>

<style scoped>
.vector-panel,
.feature-popup {
  padding: 12px;
  font-size: 0.8rem;
}

h3,
p,
dl,
dd {
  margin: 0;
}

h3 {
  font-size: 0.9rem;
}

p {
  margin-top: 8px;
  color: #aabbd4;
  line-height: 1.5;
}

.layer-actions {
  display: flex;
  gap: 8px;
  margin-top: 10px;
}

.sample-selector {
  display: grid;
  gap: 4px;
  margin-top: 10px;
}

button {
  min-height: 32px;
  padding: 0 9px;
  border: 1px solid #3b5375;
  border-radius: 6px;
  color: #dbe9ff;
  white-space: nowrap;
}

button:hover,
button[aria-checked='true'] {
  background: #284669;
}

.feature-popup {
  --popup-width: min(248px, calc(100% - 16px));
  --popup-height: min(230px, 50%);
  position: absolute;
  z-index: 2;
  top: clamp(8px, calc(var(--click-y) + 12px), calc(100% - var(--popup-height) - 8px));
  left: clamp(8px, calc(var(--click-x) + 12px), calc(100% - var(--popup-width) - 8px));
  width: var(--popup-width);
  max-height: var(--popup-height);
  overflow-y: auto;
  border: 1px solid #426083;
  border-radius: 10px;
  background: #111c30f5;
  box-shadow: 0 8px 24px #01040c70;
  overflow-wrap: anywhere;
}

h3 {
  flex: 1;
  cursor: grab;
  touch-action: none;
  user-select: none;
}
.close-feature {
  width: 26px;
  height: 26px;
}
.close-feature svg {
  width: 16px;
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

dl {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 2fr);
  gap: 5px 10px;
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid #34486a;
}

dt {
  color: #aabbd4;
}
</style>

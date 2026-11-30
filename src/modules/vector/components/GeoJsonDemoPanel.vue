<script setup lang="ts">
import { Color, Rectangle, type Viewer } from 'cesium'
import { computed, ref, shallowRef, watch } from 'vue'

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
    <h2>GeoJSON 矢量图层</h2>
    <label class="sample-selector">
      数据集
      <select v-model="sample">
        <option v-for="(definition, key) in samples" :key="key" :value="key">
          {{ definition.label }}
        </option>
      </select>
    </label>
    <p v-if="status === 'waiting'" role="status">等待地球就绪…</p>
    <p v-else-if="status === 'loading'" role="status">正在加载{{ samples[sample].label }}…</p>
    <template v-else-if="status === 'error'">
      <p role="status">{{ samples[sample].label }}加载失败。</p>
      <button type="button" @click="retry++">重试</button>
    </template>
    <template v-else>
      <p>{{ layer?.dataSource.entities.values.length }} 个图形</p>
      <div class="layer-actions">
        <button type="button" role="switch" :aria-checked="visible" @click="toggleLayer">
          显示图层
        </button>
        <button type="button" @click="locateSample">定位</button>
      </div>
      <p v-if="visible">点击地图上的点、线或面查看属性。</p>
    </template>
  </section>

  <Teleport v-if="viewer && selected" :to="viewer.container">
    <aside
      class="feature-popup"
      aria-label="要素属性"
      :style="{
        '--click-x': `${selected.position.x}px`,
        '--click-y': `${selected.position.y}px`,
      }"
      @keydown.esc.stop="popup?.clear()"
    >
      <header>
        <h3>{{ selected.entity.name || '要素属性' }}</h3>
        <button type="button" @click="popup?.clear()">关闭</button>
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

h2,
h3,
p,
dl,
dd {
  margin: 0;
}

h2,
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

.sample-selector select {
  padding: 6px 8px;
  border: 1px solid #3b5375;
  border-radius: 6px;
  background: #172942;
  color: #dbe9ff;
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

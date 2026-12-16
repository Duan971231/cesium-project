<script setup lang="ts">
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/switch/style/css'
import 'cesium/Build/Cesium/Widgets/widgets.css'

import { ElButton, ElMessage, ElSwitch } from 'element-plus'
import { computed, defineAsyncComponent, reactive, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import GlobeToolbar from '@/common/components/GlobeToolbar.vue'
import { ElSelect } from '@/common/elementPlus'
import AppIcon from '@/components/AppIcon.vue'
import FloatingPanel from '@/components/FloatingPanel.vue'
import FrameRatePanel from '@/components/FrameRatePanel.vue'
import { useCesiumViewer } from '@/composables/useCesiumViewer'
import { useLazyLayer } from '@/composables/useLazyLayer'
import type { Environment } from '@/modules/atmosphere/environment'
import { baseMaps, sceneModes } from '@/modules/map/useMapControls'

const GridPanel = defineAsyncComponent(() => import('@/modules/grid/GridPanel.vue'))
const FloodPanel = defineAsyncComponent(() => import('@/modules/experiments/flood/FloodPanel.vue'))
const experiments = reactive([
  { key: 'flood', label: '点源放水', enabled: false, settings: false },
  { key: 'dam', label: '坝体溃堤', enabled: false, settings: false },
])

const activeExperiment = ref('')
function toggleExperiment(item: (typeof experiments)[number], settings = false) {
  if (!settings) item.enabled = !item.enabled
  item.settings = item.enabled && (!settings || !item.settings)
  if (item.settings) {
    activeExperiment.value = item.key
    for (const other of experiments) if (other !== item) other.settings = false
  } else if (!item.enabled && activeExperiment.value === item.key) {
    activeExperiment.value = experiments.find((other) => other.enabled)?.key ?? ''
  }
}
const OceanPanel = defineAsyncComponent(() => import('@/modules/ocean/OceanPanel.vue'))
const PlotPanel = defineAsyncComponent(() => import('@/modules/plot/components/PlotPanel.vue'))
const RegionScreenshot = defineAsyncComponent(
  () => import('@/modules/screenshot/components/RegionScreenshot.vue'),
)
const VolumetricCloudPanel = defineAsyncComponent(
  () => import('@/modules/volumetric-clouds/components/VolumetricCloudPanel.vue'),
)
const WindPanel = defineAsyncComponent(() => import('@/modules/wind/WindPanel.vue'))

const route = useRoute()
const navigationStart = route.meta['globeStart']
const initialDemo = computed(() => {
  const demo = route.query['demo']
  return typeof demo === 'string' ? demo : ''
})
const initialTool = computed(() =>
  initialDemo.value === 'geojson' ? 'vector' : initialDemo.value ? 'demos' : undefined,
)
const tools = reactive({
  experiments: false,
  layers: false,
  plot: false,
  vector: initialTool.value === 'vector',
  demos: initialTool.value === 'demos',
  screenshot: false,
  settings: false,
})
const display = reactive({ coordinates: true, compass: false, fps: false })
const displayOptions = [
  { key: 'coordinates', label: '鼠标位置', icon: 'point' },
  { key: 'compass', label: '指北针', icon: 'compass' },
  { key: 'fps', label: '帧率', icon: 'fps' },
] as const
const windSettings = ref(false)
const cloudSettings = ref(false)
const atmosphereSettings = ref(false)
const AtmospherePanel = defineAsyncComponent(
  () => import('@/modules/atmosphere/AtmospherePanel.vue'),
)
const gridSettings = ref(false)
const plotMounted = ref(false)
watch(
  () => tools.plot,
  (open) => {
    if (open) plotMounted.value = true
  },
  { once: true },
)

const GeoJsonDemoPanel = defineAsyncComponent(
  () => import('@/modules/vector/components/GeoJsonDemoPanel.vue'),
)
const CesiumDemoPanel = defineAsyncComponent(
  () => import('@/modules/cesium-demos/components/CesiumDemoPanel.vue'),
)

const {
  viewer,
  status,
  loadingImagery,
  showImagery,
  showAtmosphere,
  atmosphereOptions,
  physicalAtmosphere,
  atmosphereError,
  heading,
  pointerCoordinates,
  resetView,
  zoom,
  baseMap,
  showTerrain,
  terrainLoading,
  terrainError,
  imageryError,
  sceneMode,
  morphing,
  setSceneMode,
} = useCesiumViewer(
  useTemplateRef('globe'),
  useTemplateRef('credits'),
  typeof navigationStart === 'number' ? navigationStart : performance.now(),
)

const {
  active: showWind,
  layer: wind,
  error: windLoadError,
} = useLazyLayer(
  false,
  async () => {
    const { useWindLayer } = await import('@/modules/wind/useWindLayer')
    return () => useWindLayer(viewer)
  },
  (layer) => layer.showWind,
)
const windLoading = computed(() => showWind.value && (!wind.value || wind.value.windLoading))

watch(terrainError, (message) => {
  if (message) ElMessage.error({ message, grouping: true })
})

const {
  active: showClouds,
  layer: clouds,
  error: cloudLoadError,
} = useLazyLayer(
  false,
  async () => {
    const { useVolumetricClouds } = await import('@/modules/volumetric-clouds/useVolumetricClouds')
    return () => useVolumetricClouds(viewer)
  },
  (layer) => layer.showClouds,
)
const {
  active: showGrid,
  layer: grid,
  error: gridLoadError,
} = useLazyLayer(
  false,
  async () => {
    const { useGrid } = await import('@/modules/grid/useGrid')
    return () => useGrid(viewer)
  },
  (layer) => layer.showGrid,
)
const {
  active: oceanMode,
  layer: ocean,
  error: oceanLoadError,
} = useLazyLayer(
  null as 'dynamic' | 'waves' | null,
  async () => {
    const { useOcean } = await import('@/modules/ocean/useOcean')
    return () => useOcean(viewer)
  },
  (layer) => layer.mode,
)
const oceanLoading = computed(() => !!oceanMode.value && (!ocean.value || ocean.value.loading))

function applyEnvironment(preset: Environment) {
  atmosphereOptions.value = { ...atmosphereOptions.value, ...preset.air }
  if (showClouds.value && clouds.value) {
    clouds.value.cloudOptions = { ...clouds.value.cloudOptions, ...preset.clouds }
  }
  if (oceanMode.value && ocean.value) {
    ocean.value.options = { ...ocean.value.options, ...preset.ocean }
  }
}

watch(showWind, (enabled) => {
  windSettings.value = enabled
})
watch(showClouds, (enabled) => {
  cloudSettings.value = enabled
})
watch(showGrid, (enabled) => {
  gridSettings.value = enabled
})

function prepareScreenshotCanvas(canvas: HTMLCanvasElement) {
  const activeViewer = viewer.value
  if (activeViewer && !activeViewer.isDestroyed() && canvas === activeViewer.scene.canvas) {
    activeViewer.scene.requestRender()
    activeViewer.render()
  }
}
</script>

<template>
  <main class="workspace">
    <section class="stage" aria-label="三维地球场景">
      <RouterLink
        class="home-link"
        :to="{ name: 'home' }"
        aria-label="山海集 · 返回首页"
        title="返回首页"
      >
        <img src="/shanhai-logo.png" alt="" width="24" height="24" />
        <span>山海集</span>
      </RouterLink>
      <div ref="globe" class="globe-container"></div>
      <div v-if="status !== 'ready'" class="scene-message" role="status">
        <template v-if="status === 'loading'">正在加载三维地球…</template>
        <template v-else>地球加载失败。请确认浏览器支持 WebGL 2，然后刷新页面。</template>
      </div>
      <div v-else-if="loadingImagery" class="imagery-progress" role="status">正在加载底图…</div>

      <GlobeToolbar :active="tools" @toggle="(key) => (tools[key] = !tools[key])" />

      <RegionScreenshot
        v-if="tools.screenshot"
        :prepare-canvas="prepareScreenshotCanvas"
        @close="tools.screenshot = false"
      />

      <div class="panel-area">
        <FloatingPanel
          v-if="tools.experiments"
          title="实验功能"
          side="left"
          icon="lab"
          @close="tools.experiments = false"
        >
          <div v-for="item in experiments" :key="item.key" class="config-row">
            <ElButton
              class="app-action tool-row"
              role="switch"
              :aria-checked="item.enabled"
              :disabled="status !== 'ready'"
              @click="toggleExperiment(item)"
            >
              <AppIcon name="terrain" />
              <span>{{ item.label }}</span>
              <span class="switch-track" aria-hidden="true"></span>
            </ElButton>
            <ElButton
              v-if="item.enabled"
              class="app-action settings-button"
              :aria-label="item.label + '参数'"
              :aria-expanded="item.settings"
              @click="toggleExperiment(item, true)"
            >
              <AppIcon name="tools" />
            </ElButton>
          </div>
          <p class="layer-hint">切换实验会暂停并隐藏上一场。打开参数可切回，关闭开关清空结果。</p>
        </FloatingPanel>
        <template v-for="item in experiments" :key="item.key">
          <FloodPanel
            v-if="item.enabled && viewer"
            :dam="item.key === 'dam'"
            :active="activeExperiment === item.key"
            :viewer="viewer"
            :hidden="!item.settings"
            :available="sceneMode === '3D' && !morphing"
            :terrain="showTerrain"
            :loading="terrainLoading"
            @enable-terrain="showTerrain = true"
            @close="item.settings = false"
          />
        </template>
        <FloatingPanel
          v-if="tools.settings"
          title="工具栏设置"
          side="right"
          icon="tools"
          @close="tools.settings = false"
        >
          <div v-for="item in displayOptions" :key="item.key" class="display-option">
            <AppIcon :name="item.icon" />
            <span>{{ item.label }}</span>
            <ElSwitch v-model="display[item.key]" :aria-label="item.label" />
          </div>
        </FloatingPanel>
        <PlotPanel
          v-if="plotMounted"
          :viewer="viewer"
          :open="tools.plot"
          @close="tools.plot = false"
        />
        <FloatingPanel
          v-if="tools.vector"
          class="vector-window"
          title="GeoJSON 矢量图层"
          side="right"
          icon="vector"
          @close="tools.vector = false"
        >
          <GeoJsonDemoPanel :viewer="viewer" />
        </FloatingPanel>
        <FloatingPanel
          v-if="tools.demos"
          class="demo-window"
          title="功能示例"
          side="right"
          icon="globe"
          @close="tools.demos = false"
        >
          <CesiumDemoPanel
            :viewer="viewer"
            :scene-mode="sceneMode"
            :morphing="morphing"
            :initial-demo="initialDemo"
          />
        </FloatingPanel>
        <FloatingPanel
          v-if="tools.layers"
          @close="tools.layers = false"
          id="scene-layers"
          title="场景图层"
          side="left"
          icon="layers"
        >
          <div class="mode-buttons" role="group" aria-label="地图视图模式">
            <ElButton
              v-for="mode in sceneModes"
              :key="mode"
              class="app-action mode-button"
              :disabled="status !== 'ready' || morphing"
              :aria-pressed="sceneMode === mode"
              :title="`切换到 ${mode}`"
              :aria-label="`切换到 ${mode}`"
              @click="setSceneMode(mode)"
            >
              {{ mode }}
            </ElButton>
          </div>
          <ElButton
            class="app-action tool-row"
            role="switch"
            :aria-checked="showImagery"
            :disabled="status !== 'ready'"
            @click="showImagery = !showImagery"
          >
            <AppIcon name="globe" />
            <span>地球底图</span>
            <span class="switch-track" aria-hidden="true"></span>
          </ElButton>
          <label class="basemap-picker">
            <span>底图来源</span>
            <ElSelect
              v-model="baseMap"
              :disabled="status !== 'ready'"
              aria-label="底图来源"
              :options="baseMaps.map(({ id, label }) => ({ value: id, label }))"
            />
          </label>
          <p v-if="imageryError && showImagery" class="layer-message" role="status">
            {{ imageryError }}
          </p>
          <ElButton
            class="app-action tool-row"
            role="switch"
            :aria-checked="showTerrain"
            :aria-busy="terrainLoading"
            :disabled="status !== 'ready'"
            @click="showTerrain = !showTerrain"
          >
            <AppIcon name="terrain" />
            <span>{{ terrainLoading ? '高程加载中…' : '地形高程' }}</span>
            <span class="switch-track" aria-hidden="true"></span>
          </ElButton>
          <p v-if="showTerrain && sceneMode === '2D'" class="layer-hint">
            高程已开启，切换到 2.5D 或 3D 可查看地形起伏。
          </p>
          <div class="config-row">
            <ElButton
              class="app-action tool-row"
              role="switch"
              :aria-checked="showAtmosphere"
              :disabled="status !== 'ready'"
              @click="showAtmosphere = !showAtmosphere"
            >
              <AppIcon name="sun" />
              <span>大气效果</span>
              <span class="switch-track" aria-hidden="true"></span>
            </ElButton>
            <ElButton
              v-if="showAtmosphere"
              class="app-action settings-button"
              title="大气参数"
              aria-label="大气参数"
              :aria-expanded="atmosphereSettings"
              @click="atmosphereSettings = !atmosphereSettings"
            >
              <AppIcon name="tools" />
            </ElButton>
          </div>
          <p v-if="atmosphereError" class="layer-message" role="status">{{ atmosphereError }}</p>
          <div class="config-row">
            <ElButton
              class="app-action tool-row"
              role="switch"
              :aria-checked="showGrid"
              :disabled="status !== 'ready'"
              @click="showGrid = !showGrid"
            >
              <AppIcon name="toolbar" />
              <span>{{ showGrid && !grid ? '网格加载中…' : '网格' }}</span>
              <span class="switch-track" aria-hidden="true"></span>
            </ElButton>
            <ElButton
              v-if="showGrid"
              class="app-action settings-button"
              title="网格参数"
              aria-label="网格参数"
              :aria-expanded="gridSettings"
              @click="gridSettings = !gridSettings"
            >
              <AppIcon name="tools" />
            </ElButton>
          </div>
          <p v-if="gridLoadError || grid?.gridError" class="layer-message" role="status">
            {{ gridLoadError || grid?.gridError }}
          </p>
          <div class="config-row">
            <ElButton
              class="app-action tool-row"
              role="switch"
              :aria-checked="showWind"
              :aria-busy="windLoading"
              :disabled="status !== 'ready'"
              @click="showWind = !showWind"
            >
              <AppIcon name="wind" />
              <span>{{ windLoading ? '风场加载中…' : '风场动画' }}</span>
              <span class="switch-track" aria-hidden="true"></span>
            </ElButton>
            <ElButton
              v-if="showWind"
              class="app-action settings-button"
              title="风场参数"
              aria-label="风场参数"
              :aria-expanded="windSettings"
              @click="windSettings = !windSettings"
            >
              <AppIcon name="tools" />
            </ElButton>
          </div>
          <p v-if="windLoadError || wind?.windError" class="layer-message" role="status">
            {{ windLoadError || wind?.windError }}
          </p>
          <div class="config-row">
            <ElButton
              class="app-action tool-row"
              role="switch"
              :aria-checked="showClouds"
              :disabled="status !== 'ready'"
              @click="showClouds = !showClouds"
            >
              <AppIcon name="cloud" />
              <span>{{ showClouds && !clouds ? '体积云加载中…' : '体积云' }}</span>
              <span class="switch-track" aria-hidden="true"></span>
            </ElButton>
            <ElButton
              v-if="showClouds"
              class="app-action settings-button"
              title="体积云参数"
              aria-label="体积云参数"
              :aria-expanded="cloudSettings"
              @click="cloudSettings = !cloudSettings"
            >
              <AppIcon name="tools" />
            </ElButton>
          </div>
          <p v-if="cloudLoadError || clouds?.cloudError" class="layer-message" role="status">
            {{ cloudLoadError || clouds?.cloudError }}
          </p>
          <ElButton
            class="app-action tool-row"
            role="switch"
            aria-checked="false"
            disabled
            title="待接入地形 WaterMask"
          >
            <AppIcon name="globe" /><span>全球水域（原生）</span
            ><span class="switch-track" aria-hidden="true"></span>
          </ElButton>
          <div class="config-row">
            <ElButton
              class="app-action tool-row"
              role="switch"
              :aria-checked="oceanMode === 'dynamic'"
              :aria-busy="oceanLoading && oceanMode === 'dynamic'"
              :disabled="status !== 'ready'"
              @click="oceanMode = oceanMode === 'dynamic' ? null : 'dynamic'"
            >
              <AppIcon name="globe" /><span>{{
                oceanLoading && oceanMode === 'dynamic' ? '水域加载中…' : '全球水域（动态）'
              }}</span
              ><span class="switch-track" aria-hidden="true"></span>
            </ElButton>
            <ElButton
              v-if="ocean && oceanMode === 'dynamic'"
              class="app-action settings-button"
              title="动态水域参数"
              aria-label="动态水域参数"
              :aria-expanded="ocean.panel"
              @click="ocean.panel = !ocean.panel"
              ><AppIcon name="tools"
            /></ElButton>
          </div>
          <div class="config-row">
            <ElButton
              class="app-action tool-row"
              role="switch"
              :aria-checked="oceanMode === 'waves'"
              :aria-busy="oceanLoading && oceanMode === 'waves'"
              :disabled="status !== 'ready'"
              @click="oceanMode = oceanMode === 'waves' ? null : 'waves'"
            >
              <AppIcon name="globe" /><span>{{
                oceanLoading && oceanMode === 'waves' ? '海浪加载中…' : '全球水域（三维）'
              }}</span
              ><span class="switch-track" aria-hidden="true"></span>
            </ElButton>
            <ElButton
              v-if="ocean && oceanMode === 'waves'"
              class="app-action settings-button"
              title="三维海浪参数"
              aria-label="三维海浪参数"
              :aria-expanded="ocean.panel"
              @click="ocean.panel = !ocean.panel"
              ><AppIcon name="tools"
            /></ElButton>
          </div>
          <p v-if="oceanLoadError || ocean?.error" class="layer-message" role="status">
            {{ oceanLoadError || ocean?.error }}
          </p>
          <p class="layer-hint">原生水域待接入。动态水域与三维海浪互斥。</p>
        </FloatingPanel>
        <GridPanel
          v-if="grid && showGrid && gridSettings"
          v-model="grid.gridOptions"
          v-model:shape="grid.gridShape"
          @view-layer="grid.viewGridLayer"
          @close="gridSettings = false"
        />
        <OceanPanel
          v-if="ocean && oceanMode && ocean.panel"
          :key="oceanMode"
          :waves="oceanMode === 'waves'"
          :flat="sceneMode === '2D' || morphing"
          :wave-status="ocean.waveStatus"
          @preview="ocean.preview"
          v-model:options="ocean.options"
          @close="ocean.panel = false"
        />
        <FloatingPanel
          v-if="showWind && windSettings"
          @close="windSettings = false"
          class="wind-panel"
          title="风场参数"
          side="right"
          icon="wind"
        >
          <WindPanel
            v-if="wind && !windLoading"
            v-model="wind.windOptions"
            :colors="wind.windColors"
            :max-speed="wind.windMaxSpeed"
            :fps="wind.windFps"
            :p95="wind.windP95"
            :time="wind.windTimeLabel"
          />
          <p v-else>正在加载风场…</p>
        </FloatingPanel>
        <AtmospherePanel
          v-if="showAtmosphere && atmosphereSettings"
          v-model="atmosphereOptions"
          v-model:physical="physicalAtmosphere"
          @preset="applyEnvironment"
          :suspended="sceneMode !== '3D' || morphing"
          @close="atmosphereSettings = false"
        />
        <VolumetricCloudPanel
          v-if="clouds && showClouds && cloudSettings"
          @close="cloudSettings = false"
          v-model="clouds.cloudOptions"
          :suspended="sceneMode !== '3D' || morphing"
        />
      </div>

      <div v-if="status === 'ready'" class="camera-controls" role="group" aria-label="视角操作">
        <div v-if="display.compass" class="compass" aria-hidden="true">
          <span>N</span>
          <AppIcon name="compass" :style="{ transform: `rotate(${-heading}deg)` }" />
        </div>
        <div class="camera-buttons">
          <ElButton class="app-action" title="放大" aria-label="放大" @click="zoom('in')">
            <AppIcon name="plus" />
          </ElButton>
          <ElButton class="app-action" title="缩小" aria-label="缩小" @click="zoom('out')">
            <AppIcon name="minus" />
          </ElButton>
          <ElButton class="app-action" title="重置视角" aria-label="重置视角" @click="resetView">
            <AppIcon name="reset" />
          </ElButton>
        </div>
      </div>
      <div ref="credits" class="scene-credits"></div>
      <FrameRatePanel
        v-if="display.fps && viewer"
        :viewer="viewer"
        :page-interval="wind && showWind && !windLoading ? wind.windFrameInterval : 0"
      />
      <div
        v-if="display.coordinates"
        class="position-info"
        role="group"
        aria-label="鼠标位置，经度、纬度"
      >
        {{ pointerCoordinates }}
      </div>
    </section>
  </main>
</template>

<style scoped>
.workspace {
  height: 100dvh;
  background: #0a101d;
}

.home-link {
  position: absolute;
  z-index: 3;
  top: 18px;
  left: 18px;
  min-height: 42px;
  background: #111c30ed;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 1px solid #34445e;
  border-radius: 8px;
  padding: 8px 11px;
  color: #d1dcf1;
  font-size: 0.875rem;
  text-decoration: none;
  white-space: nowrap;
}

.home-link:hover {
  background: #24334e;
}

.stage {
  height: 100%;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background: #080d19;
}

.globe-container,
.panel-area {
  position: absolute;
  inset: 0;
}

.wind-panel {
  top: 78px;
  width: min(265px, calc(100vw - 32px));
}

.wind-panel :deep(.panel-content) {
  max-height: max(100px, calc(100dvh - 245px));
  overflow-x: hidden;
}

.panel-area {
  z-index: 3;
  top: 64px;
  pointer-events: none;
}

.panel-area .vector-window {
  width: min(300px, calc(100vw - 20px));
}

.panel-area .demo-window {
  width: min(460px, calc(100vw - 20px));
}

.panel-area .demo-window :deep(.panel-content) {
  overflow: hidden;
  padding: 0;
}

.display-option {
  display: grid;
  grid-template-columns: 18px 1fr auto;
  align-items: center;
  gap: 9px;
  min-height: 38px;
  padding: 0 8px;
  color: #dbe5f6;
  font-size: 0.82rem;
}

.display-option svg {
  width: 17px;
  color: #96c0ff;
}

.config-row {
  display: flex;
  align-items: center;
  gap: 3px;
}

.config-row .tool-row {
  flex: 1;
  min-width: 0;
}

.settings-button {
  flex: 0 0 28px;
  height: 30px;
  border-radius: 6px;
  color: #a8cfff;
}

.settings-button:hover,
.settings-button[aria-expanded='true'] {
  background: #263c5e;
}

.settings-button svg {
  width: 16px;
}

.imagery-progress {
  position: absolute;
  bottom: 52px;
  left: 50%;
  transform: translateX(-50%);
  pointer-events: none;
  background: #111a2bcc;
  color: #d1dcf1;
  font-size: 13px;
  border-radius: 6px;
  padding: 6px 12px;
}

.scene-message {
  position: absolute;
  z-index: 2;
  inset: 50% auto auto 50%;
  width: max-content;
  max-width: calc(100% - 30px);
  border: 1px solid #34445e;
  border-radius: 10px;
  padding: 14px 21px;
  background: #111a2b;
  color: #d1dcf1;
  text-align: center;
  transform: translate(-50%, -50%);
}

.tool-row {
  display: grid;
  grid-template-columns: 18px 1fr auto;
  width: 100%;
  min-height: 42px;
  align-items: center;
  gap: 9px;
  border-radius: 6px;
  padding: 0 7px;
  color: #dbe5f6;
  font-size: 0.875rem;
  text-align: left;
  white-space: nowrap;
}

.tool-row:not(:disabled):hover {
  background: #253654;
}

.tool-row:disabled {
  color: #a2b0c7;
}

.tool-row svg {
  width: 17px;
  color: #89b7ff;
}

.tool-row:disabled svg {
  color: #8b9ebc;
}

.basemap-picker {
  display: grid;
  gap: 7px;
  padding: 6px 7px 10px;
  color: #aabbd4;
  font-size: 0.75rem;
}

.layer-message,
.layer-hint {
  margin: 2px 7px 8px;
  color: #ffc38c;
  font-size: 0.75rem;
  line-height: 1.5;
}

.layer-hint {
  color: #aabbd4;
}

.mode-buttons {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-bottom: 6px;
  border: 1px solid #334364;
  border-radius: 6px;
  background: #17243b;
}

.mode-button {
  position: relative;
  min-height: 34px;
  padding: 0;
  color: #b8d4ff;
  font-size: 0.8rem;
  font-weight: 600;
}

.mode-button + .mode-button {
  border-left: 1px solid #334364;
}

.mode-button:first-child {
  border-radius: 5px 0 0 5px;
}

.mode-button:last-child {
  border-radius: 0 5px 5px 0;
}

.mode-button:focus-visible {
  z-index: 1;
  outline-offset: -3px;
}

.mode-button[aria-pressed='true'] {
  background: #365b8c;
  color: #fff;
}

.mode-button[aria-pressed='false']:enabled:hover {
  background: #253654;
}

.mode-button:disabled {
  opacity: 0.5;
}

.switch-track {
  width: 30px;
  height: 17px;
  border-radius: 10px;
  padding: 3px;
  background: #52617a;
}

.switch-track::after {
  display: block;
  width: 11px;
  height: 11px;
  border-radius: 50%;
  background: #eef5ff;
  content: '';
}

[aria-checked='true'] .switch-track {
  background: #528de9;
}

[aria-checked='true'] .switch-track::after {
  transform: translateX(13px);
}

.camera-controls {
  position: absolute;
  z-index: 2;
  right: 22px;
  bottom: 18px;
  display: grid;
  justify-items: end;
  gap: 9px;
}

.camera-buttons,
.compass {
  overflow: hidden;
  border: 1px solid #334364;
  border-radius: 9px;
  background: #111a2bed;
}

.compass,
.camera-buttons button {
  display: grid;
  width: 40px;
  height: 38px;
  place-items: center;
  color: #b8d4ff;
}

.compass {
  height: 48px;
  padding: 4px 0;
  font: 0.7rem/1 var(--mono);
}

.camera-buttons button + button {
  border-top: 1px solid #334364;
}

.camera-buttons button:hover {
  background: #253654;
}

.camera-controls svg {
  width: 18px;
}

.compass svg {
  fill: #8ab8ff;
}

.scene-credits {
  position: absolute;
  z-index: 2;
  bottom: 8px;
  left: 12px;
  max-width: calc(100% - 80px);
  font-size: 0.75rem;
}

.position-info {
  position: absolute;
  z-index: 2;
  bottom: 38px;
  left: 12px;
  border: 1px solid #34445e;
  border-radius: 8px;
  background: #111a2bed;
  padding: 5px 9px;
  color: #d7e4fa;
  font: 0.75rem/1.4 var(--mono);
  pointer-events: none;
  white-space: nowrap;
}

@media (max-width: 580px) {
  .wind-panel {
    top: 64px;
  }

  .home-link span {
    display: none;
  }

  .home-link {
    left: 10px;
    top: 16px;
    gap: 0;
    padding-inline: 6px;
    font-size: 0.75rem;
  }

  .tool-row {
    grid-template-columns: 14px 1fr auto;
    gap: 4px;
    padding-inline: 2px;
    font-size: 0.76rem;
  }

  .tool-row svg {
    width: 14px;
  }

  .camera-controls {
    right: 10px;
  }

  .position-info {
    max-width: calc(100% - 76px);
  }
}
</style>

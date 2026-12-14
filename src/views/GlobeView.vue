<script setup lang="ts">
import 'element-plus/es/components/message/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/slider/style/css'
import 'element-plus/es/components/switch/style/css'
import 'cesium/Build/Cesium/Widgets/widgets.css'

import { ElButton, ElMessage, ElSlider, ElSwitch } from 'element-plus'
import { computed, defineAsyncComponent, reactive, ref, useTemplateRef, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'

import GlobeToolbar from '@/common/components/GlobeToolbar.vue'
import { ElSelect } from '@/common/elementPlus'
import AppIcon from '@/components/AppIcon.vue'
import FloatingPanel from '@/components/FloatingPanel.vue'
import FrameRatePanel from '@/components/FrameRatePanel.vue'
import { useCesiumViewer } from '@/composables/useCesiumViewer'
import type { Environment } from '@/modules/atmosphere/environment'
import GridPanel from '@/modules/grid/GridPanel.vue'
import { useGrid } from '@/modules/grid/useGrid'
import { baseMaps, sceneModes } from '@/modules/map/useMapControls'
import OceanPanel from '@/modules/ocean/OceanPanel.vue'
import { useOcean } from '@/modules/ocean/useOcean'
import PlotPanel from '@/modules/plot/components/PlotPanel.vue'
import { RegionScreenshot } from '@/modules/screenshot'
import VolumetricCloudPanel from '@/modules/volumetric-clouds/components/VolumetricCloudPanel.vue'
import { useVolumetricClouds } from '@/modules/volumetric-clouds/useVolumetricClouds'
import { useWindLayer } from '@/modules/wind/useWindLayer'

const route = useRoute()
const initialDemo = computed(() => {
  const demo = route.query['demo']
  return typeof demo === 'string' ? demo : ''
})
const initialTool = computed(() =>
  initialDemo.value === 'geojson' ? 'vector' : initialDemo.value ? 'demos' : undefined,
)
const tools = reactive({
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

const GeoJsonDemoPanel = defineAsyncComponent(
  () => import('@/modules/vector/components/GeoJsonDemoPanel.vue'),
)
const CesiumDemoPanel = defineAsyncComponent(
  () => import('@/modules/cesium-demos/components/CesiumDemoPanel.vue'),
)

const {
  viewer,
  status,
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
} = useCesiumViewer(useTemplateRef('globe'), useTemplateRef('credits'))

const {
  showWind,
  windLoading,
  windError,
  windTimeLabel,
  windDensity,
  windSpeed,
  windEngine,
  windBackend,
  windWarning,
  windDensityMax,
  windFps,
  windFrameInterval,
  windP95,
} = useWindLayer(viewer, useTemplateRef('windCanvas'))

watch(terrainError, (message) => {
  if (message) ElMessage.error({ message, grouping: true })
})

const { showClouds, cloudOptions, cloudError } = useVolumetricClouds(viewer)
const { showGrid, gridShape, gridOptions, gridError, viewGridLayer } = useGrid(viewer)
const {
  mode: oceanMode,
  waveStatus,
  preview: previewWaves,
  panel: oceanSettings,
  options: oceanOptions,
  loading: oceanLoading,
  error: oceanError,
} = useOcean(viewer)

function applyEnvironment(preset: Environment) {
  atmosphereOptions.value = { ...atmosphereOptions.value, ...preset.air }
  if (showClouds.value) cloudOptions.value = { ...cloudOptions.value, ...preset.clouds }
  if (oceanMode.value) oceanOptions.value = { ...oceanOptions.value, ...preset.ocean }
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
      <canvas ref="windCanvas" class="wind-canvas" aria-hidden="true"></canvas>
      <div v-if="status !== 'ready'" class="scene-message" role="status">
        <template v-if="status === 'loading'">正在加载三维地球…</template>
        <template v-else>地球加载失败。请确认浏览器支持 WebGL 2，然后刷新页面。</template>
      </div>

      <GlobeToolbar :active="tools" @toggle="(key) => (tools[key] = !tools[key])" />

      <RegionScreenshot
        v-if="tools.screenshot"
        :prepare-canvas="prepareScreenshotCanvas"
        @close="tools.screenshot = false"
      />

      <div class="panel-area">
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
        <PlotPanel :viewer="viewer" :open="tools.plot" @close="tools.plot = false" />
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
              <span>网格</span>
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
          <p v-if="gridError" class="layer-message" role="status">{{ gridError }}</p>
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
          <p v-if="windError" class="layer-message" role="status">{{ windError }}</p>
          <div class="config-row">
            <ElButton
              class="app-action tool-row"
              role="switch"
              :aria-checked="showClouds"
              :disabled="status !== 'ready'"
              @click="showClouds = !showClouds"
            >
              <AppIcon name="cloud" />
              <span>体积云</span>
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
          <p v-if="cloudError" class="layer-message" role="status">{{ cloudError }}</p>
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
              v-if="oceanMode === 'dynamic'"
              class="app-action settings-button"
              title="动态水域参数"
              aria-label="动态水域参数"
              :aria-expanded="oceanSettings"
              @click="oceanSettings = !oceanSettings"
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
              v-if="oceanMode === 'waves'"
              class="app-action settings-button"
              title="三维海浪参数"
              aria-label="三维海浪参数"
              :aria-expanded="oceanSettings"
              @click="oceanSettings = !oceanSettings"
              ><AppIcon name="tools"
            /></ElButton>
          </div>
          <p v-if="oceanError" class="layer-message" role="status">{{ oceanError }}</p>
          <p class="layer-hint">原生水域待接入。动态水域与三维海浪互斥。</p>
        </FloatingPanel>
        <GridPanel
          v-if="showGrid && gridSettings"
          v-model="gridOptions"
          v-model:shape="gridShape"
          @view-layer="viewGridLayer"
          @close="gridSettings = false"
        />
        <OceanPanel
          v-if="oceanMode && oceanSettings"
          :key="oceanMode"
          :waves="oceanMode === 'waves'"
          :flat="sceneMode === '2D' || morphing"
          :wave-status="waveStatus"
          @preview="previewWaves"
          v-model:options="oceanOptions"
          @close="oceanSettings = false"
        />
        <FloatingPanel
          v-if="showWind && windSettings"
          @close="windSettings = false"
          class="wind-panel"
          title="风场参数"
          side="right"
          icon="wind"
        >
          <div class="wind-controls">
            <p v-if="windFps" aria-label="风场页面流畅度">
              页面 {{ windFps }} fps · 帧间隔 P95 {{ windP95 }} ms
            </p>
            <label>
              <span
                >渲染模式 <output>{{ windBackend }}</output></span
              >
              <ElSelect
                v-model="windEngine"
                aria-label="风场渲染模式"
                :options="[
                  { value: 'auto', label: '自动（推荐）' },
                  { value: 'gpu', label: 'GPU 高性能' },
                  { value: 'canvas', label: 'Canvas 兼容' },
                ]"
              />
            </label>
            <p v-if="windWarning" role="status">{{ windWarning }}</p>
            <label>
              <span
                >粒子密度 <output>{{ windDensity }}</output></span
              >
              <ElSlider
                :show-tooltip="false"
                :model-value="windDensity"
                @change="windDensity = Number($event)"
                :min="256"
                :max="windDensityMax"
                :step="1"
              />
            </label>
            <label>
              <span
                >动画速度 <output>{{ windSpeed.toFixed(1) }}×</output></span
              >
              <ElSlider :show-tooltip="false" v-model="windSpeed" :min="0.2" :max="3" :step="0.1" />
            </label>
            <div class="wind-legend" aria-label="风速色标，单位米每秒">
              <span>风速 m/s</span>
              <div class="wind-colorbar"></div>
              <div class="wind-ticks">
                <span>0</span><span>10</span><span>20</span><span>30+</span>
              </div>
            </div>
            <p>GFS · 近地面 10 m · 1° 网格</p>
            <p v-if="windTimeLabel">{{ windTimeLabel }}</p>
            <p>本地数据快照，非实时天气。<br />粒子沿风的去向流动，动画已加速。</p>
          </div>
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
          v-if="showClouds && cloudSettings"
          @close="cloudSettings = false"
          v-model="cloudOptions"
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
        :page-interval="showWind && !windLoading ? windFrameInterval : 0"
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

.wind-canvas {
  position: absolute;
  z-index: 1;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.wind-panel {
  top: 78px;
}

.wind-panel :deep(.panel-content) {
  max-height: max(100px, calc(100dvh - 245px));
  overflow-x: hidden;
}

.wind-controls {
  display: grid;
  gap: 10px;
  margin: 4px 7px 12px;
  color: #aabbd4;
  font-size: 0.7rem;
}

.wind-controls label {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 5px;
}

.wind-controls label > span,
.wind-ticks {
  display: flex;
  justify-content: space-between;
}

.wind-controls p {
  margin: 0;
  line-height: 1.5;
}

.wind-colorbar {
  height: 6px;
  margin: 5px 0;
  border-radius: 4px;
  background: linear-gradient(90deg, #8bd9ff, #5ce5e0, #91ed9b, #f5eb83, #ffb767, #ff7784);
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

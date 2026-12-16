<script setup lang="ts">
import 'element-plus/es/components/input-number/style/css'
import 'element-plus/es/components/slider/style/css'

import { ElButton, ElInputNumber, ElSlider, ElSwitch } from 'element-plus'
import { computed, watch } from 'vue'

import { ElSelect } from '@/common/elementPlus'
import FloatingPanel from '@/components/FloatingPanel.vue'

import { canExpand, gridLimit, maxSpacing } from './solver'
import { type FloodProps, useFlood } from './useFlood'

const props = defineProps<FloodProps>()
defineEmits<{ close: []; enableTerrain: [] }>()
const {
  model,
  extending,
  config,
  dam: reservoir,
  inlet,
  zone,
  fine,
  planned,
  shallowPoint,
  style,
  speed,
  center,
  demo,
  coordinates,
  frame,
  grid,
  measure,
  locked,
  running,
  stopped,
  busy,
  progress,
  picking,
  error,
  pick,
  valley,
  preview,
  replay,
  locate,
  inspectFlow,
  start,
  pause,
  resume,
  reset,
} = useFlood(props)
const models = [
  { label: '自动扩展 · 浅水', value: 'auto' },
  { label: '局部 CFD + VOF', value: 'local' },
  { label: '区域浅水方程', value: 'region' },
].filter((item) => !props.dam || item.value !== 'auto')
const spacing = computed({
  get: () => config.width / config.n,
  set: (value: number) => (config.width = value * config.n),
})
const scales = [1, 2, 4, 8, 16, 32].map((value) => ({
  value,
  label: value + ' m / 格',
}))
const fineGrid = computed(() => fine.value && spacing.value <= 16)
const side = computed(() => gridLimit({ ...config, fine: fineGrid.value }))
const lastSpacing = computed(() => (fineGrid.value ? 16 : maxSpacing))
const inletFields = computed(
  () =>
    [
      ['radius', '出水半径 · m', 0.1, config.width / 2, 0.5],
      ['velocity', '水平初速 · m/s', 0, 30, 0.5],
      ['bearing', '方位角 · °', 0, 360, 15],
      ['ramp', '启停各用 · s', 0, config.duration / 2, 0.5],
    ] as const,
)
const currentSpacing = computed(() =>
  grid.value ? grid.value.width / grid.value.n : spacing.value,
)
const atLimit = computed(
  () => config.grow && grid.value && !canExpand(grid.value, !!config.coarsen),
)

const landscapes = [
  { label: '弯曲河谷', value: 'valley' },
  { label: '阶梯跌水', value: 'steps' },
  { label: '街区阻水', value: 'blocks' },
  { label: '平底试验槽', value: 'tank' },
]
const directions = [
  { label: '北 → 南', value: 'north' },
  { label: '南 → 北', value: 'south' },
  { label: '东 → 西', value: 'east' },
  { label: '西 → 东', value: 'west' },
]
const damFields = [
  ['head', '坝址蓄水深 · m', 0.5, 500, 0.5],
  ['gap', '最终溃口宽 · m', 1, 10000, 1],
  ['delay', '起溃时间 · s', 0, 86400, 1],
  ['opening', '发展时长 · s', 0, 86400, 1],
] as const
const fields = [
  ['width', '区域边长 · m', 50, 10000, 10],
  ['flow', '峰值流量 · m³/s', 1, 10000, 10],
  ['duration', '放水时长 · s', 1, 86400, 30],
  ['horizon', '模拟时长 · s', 1, 86400, 60],
  ['roughness', 'Manning 糙率 n', 0.005, 0.3, 0.005],
  ['threshold', '淹没阈值 · m', 0.001, 5, 0.01],
] as const
const visibleFields = computed(() =>
  fields.filter(([key]) =>
    props.dam ? !['flow', 'duration'].includes(key) : !config.grow || key !== 'width',
  ),
)
const resolutions = computed(() =>
  (config.cfd ? [25, 33, 41, 57] : [49, 97, 161, 257]).map((value) => ({
    value,
    label: value + ' × ' + value,
  })),
)
const rates = [0.25, 0.5, 1, 5, 10, 30, 60, 120].map((value) => ({ value, label: value + ' ×' }))
const modes = ['当前水深', '流速', '历史最大水深', '首次淹没'].map((label, value) => ({
  label,
  value,
}))
modes.unshift({ label: '三维水流', value: 4 })
const unit = computed(() => (style.mode === 1 ? 'm/s' : style.mode === 3 ? 's' : 'm'))
watch(
  () => style.mode,
  (m) => (style.range = m === 3 ? config.horizon : m === 1 ? 5 : 3),
)
const status = computed(() =>
  busy.value
    ? '高程采样 ' + progress.value + '%'
    : frame.value?.finished
      ? '已完成'
      : !frame.value
        ? '待启动'
        : !running.value
          ? '已暂停'
          : props.dam
            ? frame.value.opening === 0
              ? '蓄水待溃'
              : frame.value.opening < 1
                ? '溃口发展中'
                : '库水下泄'
            : frame.value.feeding && !stopped.value
              ? '放水中'
              : '退水中',
)
const number = (value: number) => value.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
const balance = computed(() => {
  const f = frame.value
  const total = (f?.initial ?? 0) + (f?.input ?? 0)
  return f && total ? Number((((total - f.stored - f.output) / total) * 100).toFixed(5)) : 0
})
</script>

<template>
  <FloatingPanel
    class="flood"
    :hidden="hidden"
    :title="props.dam ? '坝体溃堤' : '点源放水'"
    side="right"
    icon="lab"
    @close="$emit('close')"
  >
    <div class="body">
      <div class="row">
        <strong>{{
          config.cfd ? '三维 CFD · VOF' : config.grow ? '自动扩展 · 浅水' : '区域浅水'
        }}</strong
        ><span class="badge">{{ extending ? '扩展地形 ' + progress + '%' : status }}</span>
      </div>
      <p v-if="!available">请切换到 3D 视图。切换视图模式或地形会清除当前计算。</p>
      <template v-else>
        <div v-if="!locked" class="section">
          <label
            >计算模型<ElSelect v-model="model" size="small" aria-label="计算模型" :options="models"
          /></label>
          <template v-if="config.grow">
            <label
              >初始采样间距<ElSelect
                v-model="spacing"
                size="small"
                :options="scales"
                aria-label="地形采样间距"
            /></label>
            <label v-if="spacing <= 16">
              精细扩展至 513²<ElSwitch v-model="fine" size="small" aria-label="精细扩展" />
            </label>
            <label v-if="spacing < lastSpacing">
              允许增大间距继续扩展<ElSwitch
                v-model="config.coarsen"
                size="small"
                aria-label="允许增大间距继续扩展"
              />
            </label>
            <p>
              边长 {{ config.width }} → {{ spacing * side }} m，保持 {{ spacing }} m 间距。
              <template v-if="fineGrid">精细扩展增加采样时间与内存占用。</template>
              <template v-if="config.coarsen && spacing < lastSpacing">
                水头再次接近边界时，间距逐次翻倍，最大边长
                {{ lastSpacing * side }} m，窄沟细节会减少。
              </template>
              到达上限后按所选边界处理。
            </p>
          </template>
          <label v-if="!terrain"
            >合成地形<ElSelect
              v-model="config.landscape"
              size="small"
              :options="landscapes"
              aria-label="合成地形"
          /></label>
          <div class="buttons">
            <ElButton
              v-if="!terrain && !props.dam"
              size="small"
              type="primary"
              :disabled="loading"
              @click="preview"
              >一键演示放水</ElButton
            >
            <ElButton v-if="!terrain" size="small" @click="$emit('enableTerrain')"
              >开启地形高程</ElButton
            >
            <ElButton
              v-else
              size="small"
              type="primary"
              :disabled="loading"
              @click="pick('source')"
              >{{
                loading
                  ? '地形加载中'
                  : picking === 'source'
                    ? '取消选点'
                    : props.dam
                      ? '地图选坝址'
                      : '地图选水源'
              }}</ElButton
            >
            <ElButton v-if="!terrain && props.dam" size="small" type="primary" @click="valley"
              >载入合成场景</ElButton
            >
            <ElButton v-if="center && (terrain || props.dam)" size="small" @click="locate"
              >定位</ElButton
            >
          </div>
          <p v-if="!props.dam && !terrain">
            演示将自动拉近到橙色水源，放水
            {{ config.duration }} 秒。要在实景中选点，请开启地形高程。
          </p>
          <p v-else-if="!props.dam">
            放大地图，点「地图选水源」后左键点地面，再点「开始模拟」。关闭图层中的地形高程可体验合成演示。
          </p>
          <p v-else-if="!center">
            {{ terrain ? '放大至目标区域，点击地面设置位置。' : '开启地形高程或载入合成场景。' }}
            坝体横贯区域中心，点击位置为溃口中心。
          </p>
        </div>
        <div v-if="center" class="row">
          <span :class="{ warn: demo }">{{ demo ? '合成地形 · 非实景' : '场景高程' }}</span>
          <span>{{ coordinates }}</span>
        </div>
        <p v-if="picking" class="warn">
          左键选取{{ picking === 'source' ? (props.dam ? '坝址' : '放水点') : '监测点' }}，右键取消
        </p>
        <p v-if="error" role="alert" class="warn">{{ error }}</p>
        <div class="buttons">
          <ElButton
            v-if="!locked && (terrain || props.dam)"
            size="small"
            type="primary"
            :disabled="!center || !!picking || loading"
            @click="start"
            >开始模拟</ElButton
          >
          <template v-if="frame">
            <ElButton
              size="small"
              type="primary"
              :disabled="frame.finished"
              @click="running ? pause() : resume()"
              >{{ running ? '暂停' : '继续' }}</ElButton
            >
            <ElButton
              v-if="!props.dam && frame.feeding && !stopped"
              size="small"
              @click="stopped = true"
              >停止放水</ElButton
            >
            <ElButton v-else-if="!props.dam" size="small" type="primary" @click="replay"
              >重新放水</ElButton
            >
            <ElButton size="small" @click="inspectFlow()" title="近看监测点或水源">斜视</ElButton>
            <ElButton
              v-if="!props.dam"
              size="small"
              :disabled="!frame.wet"
              title="定位当前达到淹没阈值且离水源最远的位置"
              @click="inspectFlow(true)"
              >看水头</ElButton
            >
            <ElButton size="small" @click="locate">全景</ElButton>
          </template>
          <ElButton v-if="locked" size="small" @click="reset">{{
            busy ? '取消采样' : '重置'
          }}</ElButton>
        </div>
        <div v-if="frame" class="section">
          <div class="row">
            <strong>{{ number(frame.time) }} / {{ config.horizon }} s</strong
            ><span
              >{{ number(props.dam ? frame.downstreamWet : frame.wet) }} m²
              {{ props.dam ? '下游淹没' : '淹没' }}</span
            >
          </div>
          <p v-if="props.dam">
            溃口进度 {{ number(frame.opening * 100) }}% · 含库区总面积 {{ number(frame.wet) }} m²
          </p>
          <p v-else>
            <span class="warn">橙点为水源</span> ·
            <template v-if="frame.feeding && !stopped">
              剩余放水 {{ number(config.duration - frame.time) }} s
            </template>
            <template v-else>已停水，「重新放水」将从头模拟。</template>
          </p>
          <template v-if="config.grow && grid">
            <div class="row">
              <span>当前边长 {{ grid.width }} m · {{ currentSpacing }} m / 格</span>
              <span>源到边界 {{ grid.width / 2 }} m</span>
            </div>
            <p v-if="frame.output > 0.01" class="warn">
              已有 {{ number(frame.output) }} m³ 流出计算区，区外不再追踪。
              <template v-if="!config.coarsen && spacing < lastSpacing"
                >重置后开启「允许增大间距继续扩展」可追踪更远。</template
              >
            </p>
            <p v-else-if="atLimit" class="warn">
              已到扩展上限，{{ config.open ? '水流到达边界后计入出流' : '边界将反射水流' }}。
            </p>
            <p v-if="currentSpacing > spacing">
              初始间距 {{ spacing }} m，扩展后已合并网格。历史峰深取覆盖格最大值，首淹取最早时间。
            </p>
          </template>
          <p v-if="frame.volume">
            垂向 {{ frame.volume.layers }} 层 · 层厚 {{ number(frame.volume.dz) }} m ·
            速度为水平深度平均
          </p>
          <div class="track">
            <div :style="{ width: (100 * frame.time) / config.horizon + '%' }"></div>
          </div>
          <div class="metrics">
            <span
              >最大水深 <b>{{ number(frame.deepest) }} m</b></span
            >
            <span
              >最大流速 <b>{{ number(frame.fastest) }} m/s</b></span
            >
            <span
              >{{ props.dam ? '初始库容' : '入流' }}
              <b>{{ number(props.dam ? frame.initial : frame.input) }} m³</b></span
            >
            <span
              >出流 <b>{{ number(frame.output) }} m³</b></span
            >
            <span
              >存水 <b>{{ number(frame.stored) }} m³</b></span
            >
            <span
              >收支差 <b>{{ balance }}%</b></span
            >
          </div>
          <div class="row">
            <ElButton size="small" @click="pick('probe')">{{
              picking === 'probe' ? '取消选点' : '地图监测点'
            }}</ElButton>
            <span v-if="grid">高程 {{ number(grid.low) }} ~ {{ number(grid.high) }} m</span>
          </div>
          <p v-if="grid && !demo && grid.high - grid.low < 0.01" class="warn">
            区域近乎平坦，请核对高程数据。
          </p>
          <div v-if="measure" class="metrics">
            <span>水深 {{ number(measure.depth) }} m</span
            ><span>流速 {{ number(measure.speed) }} m/s</span>
            <span>峰深 {{ number(measure.peak) }} m</span
            ><span>首淹 {{ measure.arrival < 0 ? '未到达' : number(measure.arrival) + ' s' }}</span>
          </div>
        </div>
        <label
          >目标倍速<ElSelect v-model="speed" size="small" :options="rates" aria-label="目标倍速"
        /></label>
        <div v-if="!locked" class="section">
          <div class="row">
            <strong>{{ props.dam ? '计算域与坝体' : '计算域与水源' }}</strong
            ><span>网格 {{ number(config.width / config.n) }} m</span>
          </div>
          <label v-if="!config.grow"
            >网格分辨率<ElSelect
              v-model="config.n"
              size="small"
              :options="resolutions"
              aria-label="网格分辨率"
          /></label>
          <label v-for="[key, title, min, max, step] in visibleFields" :key="key"
            >{{ title }}
            <ElInputNumber
              :model-value="config[key]"
              size="small"
              :min="min"
              :max="key === 'width' && config.cfd ? 500 : max"
              :step="step"
              :aria-label="title"
              :value-on-clear="min"
              @change="(value) => (config[key] = value ?? min)"
            />
          </label>
          <template v-if="props.dam">
            <label
              >上游 → 下游<ElSelect
                v-model="reservoir.upstream"
                size="small"
                aria-label="上游方向"
                :options="directions"
            /></label>
            <label v-for="[key, title, min, max, step] in damFields" :key="key"
              >{{ title }}
              <ElInputNumber
                v-model="reservoir[key]"
                size="small"
                :aria-label="title"
                :min="min"
                :max="key === 'gap' ? config.width : max"
                :step="step"
                :value-on-clear="min"
              />
            </label>
            <p>坝顶高于初始水面。溃口按设定时长降至原地面，填 0 即瞬时开启。仅下游可出流。</p>
          </template>
          <label v-else
            >{{
              config.triangle
                ? '三角过程线 · 中点达峰'
                : shallowPoint && inlet.ramp
                  ? '梯形过程线'
                  : '恒定流量'
            }}<ElSwitch v-model="config.triangle" size="small" aria-label="三角过程线"
          /></label>
          <template v-if="shallowPoint">
            <label
              v-for="[key, title, min, max, step] in inletFields"
              :key="key"
              v-show="key !== 'ramp' || !config.triangle"
            >
              {{ title }}
              <ElInputNumber
                v-model="inlet[key]"
                size="small"
                :min="min"
                :max="max"
                :step="step"
                :disabled="key === 'bearing' && !inlet.velocity"
                :aria-label="title"
                :value-on-clear="min"
              />
            </label>
            <p>
              初速为 0 时随地势流动。方位角从正北顺时针计算，90° 向东。<template
                v-if="!config.triangle && inlet.ramp"
                >启停阶段线性增减流量。</template
              >
            </p>
            <label
              >水源附近单设糙率<ElSwitch
                v-model="zone.enabled"
                size="small"
                aria-label="局部糙率分区"
            /></label>
            <template v-if="zone.enabled">
              <label
                >分区半径 · m<ElInputNumber
                  v-model="zone.radius"
                  size="small"
                  :min="1"
                  :max="10000"
                  :step="5"
                  :value-on-clear="30"
                  aria-label="分区半径"
              /></label>
              <label
                >圈内 Manning n<ElInputNumber
                  v-model="zone.roughness"
                  size="small"
                  :min="0.005"
                  :max="0.3"
                  :step="0.005"
                  :value-on-clear="0.02"
                  aria-label="圈内糙率"
              /></label>
            </template>
          </template>
          <label
            >{{ config.open ? '开放边界 · 只出不进' : '封闭边界 · 反射'
            }}<ElSwitch v-model="config.open" size="small" aria-label="开放边界"
          /></label>
          <p v-if="!props.dam">
            计划放水
            {{ number(planned) }}
            m³。网格越细，计算越慢，地形细节受原始高程限制。
          </p>
        </div>
        <p v-else>
          边长 {{ number(grid?.width ?? config.width) }} m · 网格 {{ grid?.n ?? config.n }}² ·
          {{ number(currentSpacing) }} m · 阈值 {{ config.threshold }} m ·
          {{ config.open ? '开放' : '封闭' }}边界。重置后可修改工况。
        </p>
        <p v-if="shallowPoint && inlet.radius * 2 <= currentSpacing" class="warn">
          出水口直径不超过一格，入流集中在中心格。减小间距可改善近场细节。
        </p>
        <div class="section">
          <label
            ><strong>水面显示</strong
            ><ElSelect v-model="style.mode" size="small" :options="modes" aria-label="水面显示"
          /></label>
          <template v-if="style.mode === 4">
            <label
              >波浪强度<ElSlider
                v-model="style.wave"
                :min="0"
                :max="2"
                :step="0.05"
                aria-label="波浪强度"
            /></label>
            <label
              >急流泡沫<ElSlider
                v-model="style.foam"
                :min="0"
                :max="2"
                :step="0.05"
                aria-label="急流泡沫"
            /></label>
            <label
              >泥沙色调<ElSlider
                v-model="style.mud"
                :min="0"
                :max="1"
                :step="0.05"
                aria-label="泥沙色调"
            /></label>
            <p>
              「斜视」近看中心或已选监测点。波纹与泡沫用于表现流向，精确读数请切换到「当前水深」。
            </p>
          </template>
          <template v-else>
            <div class="scale" :class="{ warm: style.mode % 2 }"></div>
            <div class="row">
              <span>0 {{ unit }}</span
              ><span>≥ {{ style.range }} {{ unit }}</span>
            </div>
            <label
              >色阶上限 · {{ unit
              }}<ElInputNumber
                v-model="style.range"
                :min="0.01"
                :max="86400"
                :step="style.mode === 3 ? 60 : 0.5"
                :value-on-clear="3"
                size="small"
                aria-label="色阶上限"
            /></label>
          </template>
          <label
            >不透明度<ElSlider
              v-model="style.opacity"
              :min="0.1"
              :max="1"
              :step="0.05"
              aria-label="不透明度"
          /></label>
          <label v-if="!config.cfd || style.mode !== 4"
            >显示抬升 · m<ElInputNumber
              v-model="style.lift"
              :min="0"
              :max="20"
              :step="0.25"
              :value-on-clear="0"
              size="small"
              aria-label="显示抬升"
          /></label>
        </div>
        <p>
          {{
            config.cfd
              ? '局部自由表面模型，空气按大气压处理。最大边长 500 m。'
              : '区域模型采用深度平均流速。'
          }}
          未计下渗、排水及坝体材料侵蚀。切换地形或离开 3D 将清空结果。未经校准，请勿用于预警。
        </p>
      </template>
    </div>
  </FloatingPanel>
</template>

<style scoped>
.flood.flood {
  width: min(338px, calc(100vw - 20px));
}
.body,
.section {
  display: grid;
  gap: 9px;
  min-width: 0;
}
.body {
  padding: 4px 6px;
  color: #cadbf4;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}
.section {
  border-top: 1px solid #354562;
  padding-top: 10px;
}
.row,
label,
.buttons {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}
.buttons {
  justify-content: flex-start;
  flex-wrap: wrap;
}
.buttons .el-button {
  margin: 0;
}
label :is(.el-input-number, .el-select, .el-slider) {
  width: 142px;
}
label .el-slider {
  margin-right: 7px;
  width: 128px;
}
.badge {
  color: #7ce3d9;
  background: #173e4a;
  border-radius: 5px;
  padding: 3px 8px;
}
p {
  margin: 0;
  color: #97adcc;
  line-height: 1.65;
}
.warn {
  color: #ffc184;
}
strong {
  color: #eef6ff;
  font-size: 13px;
}
.metrics {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 7px;
  background: #0c1729;
  border-radius: 6px;
  padding: 9px;
}
b {
  font-weight: 500;
  color: #96dcff;
}
.track,
.scale {
  overflow: hidden;
  height: 5px;
  border-radius: 3px;
  background: #334665;
}
.track div {
  height: 100%;
  background: #5cd7cb;
}
.scale {
  background: linear-gradient(90deg, #40ebe8, #05339e);
}
.warm {
  background: linear-gradient(90deg, #ff571f, #ffe052, #1a6efa);
}
</style>

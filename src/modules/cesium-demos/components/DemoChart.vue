<script setup lang="ts">
import { useTemplateRef, watchEffect } from 'vue'

const props = defineProps<{
  label: string
  xUnit: string
  yUnit: string
  points: readonly { x: number; y: number | undefined }[]
}>()
const canvas = useTemplateRef('chart')

watchEffect(() => {
  const target = canvas.value
  const ctx = target?.getContext('2d')
  if (!target || !ctx) return
  const { width, height } = target
  ctx.clearRect(0, 0, width, height)
  const values = props.points.flatMap((point) => (point.y === undefined ? [] : [point.y]))
  const first = props.points[0]
  const last = props.points.at(-1)
  if (!first || !last || !values.length) return
  const min = Math.min(...values)
  const max = Math.max(...values)
  const left = 45
  const right = width - 12
  const top = 15
  const bottom = height - 27
  const projectX = (x: number) =>
    left + ((x - first.x) / Math.max(1, last.x - first.x)) * (right - left)
  const projectY = (y: number) => bottom - ((y - min) / Math.max(1, max - min)) * (bottom - top)
  ctx.font = '11px sans-serif'
  ctx.fillStyle = '#b3c7e4'
  ctx.strokeStyle = '#405574'
  ctx.lineWidth = 1
  for (const y of [min, (min + max) * 0.5, max]) {
    const row = projectY(y)
    ctx.fillText(`${y.toFixed(0)}${props.yUnit}`, 4, row + 4)
    ctx.beginPath()
    ctx.moveTo(left, row)
    ctx.lineTo(right, row)
    ctx.stroke()
  }
  ctx.fillText(`${first.x.toFixed(0)} ${props.xUnit}`, left, height - 7)
  const end = `${last.x.toFixed(0)} ${props.xUnit}`
  ctx.fillText(end, right - ctx.measureText(end).width, height - 7)
  ctx.strokeStyle = '#7fe3cb'
  ctx.lineWidth = 2
  ctx.beginPath()
  let connected = false
  for (const { x, y } of props.points) {
    if (y === undefined) {
      connected = false
      continue
    }
    const screenX = projectX(x)
    const screenY = projectY(y)
    if (connected) ctx.lineTo(screenX, screenY)
    else ctx.moveTo(screenX, screenY)
    connected = true
  }
  ctx.stroke()
})
</script>

<template>
  <figure>
    <figcaption>{{ label }}</figcaption>
    <canvas ref="chart" width="286" height="135" role="img" :aria-label="label" />
  </figure>
</template>

<style scoped>
figure {
  margin: 3px 0 0;
}
figcaption {
  margin-bottom: 5px;
  color: #dbe9ff;
}
canvas {
  display: block;
  width: 100%;
  border-radius: 6px;
  background: #0a1323;
}
</style>

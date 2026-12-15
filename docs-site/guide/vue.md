# Vue 组件生命周期

工程篇 · CesiumJS 1.144.0

在 Vue 3 项目中，先按 [Vite 集成](./vite) 准备依赖和资源路径。HTML 保留 Vue 应用挂载点，地球容器改由组件渲染，入口只负责挂载 Vue 应用。

## 可复用组件

```vue
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Color, Viewer } from 'cesium'
import 'cesium/Build/Cesium/Widgets/widgets.css'

const container = ref<HTMLElement | null>(null)
const error = ref('')
let map: Viewer | undefined

onMounted(() => {
  if (!container.value) return
  try {
    map = new Viewer(container.value, {
      baseLayer: false,
      baseLayerPicker: false,
      geocoder: false,
    })
    map.scene.globe.baseColor = Color.TEAL
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '地球创建失败'
  }
})

onBeforeUnmount(() => {
  if (map && !map.isDestroyed()) map.destroy()
  map = undefined
})
</script>

<template>
  <p v-if="error" role="alert">{{ error }}</p>
  <div ref="container" style="height: 70vh"></div>
</template>
```

## 放到页面中

将组件保存为 EarthView.vue，在父组件导入并渲染。页面应显示青色地球。切换页面后再返回，确认只有一个画布。Viewer 保存在普通变量中，可以避免递归代理复杂对象。需要响应实例替换时可用 shallowRef。

## 异步加载

地形请求完成前组件可能已卸载。提交异步结果前检查实例是否仍然存在并且未销毁。自行建立的定时器、外部事件和请求需要各自清理。[Vue 3 生命周期](https://cn.vuejs.org/api/composition-api-lifecycle.html)

---

官方 API · [Viewer](https://cesium.com/learn/cesiumjs/ref-doc/Viewer.html) · [1.144 源码](https://github.com/CesiumGS/cesium/tree/1.144/packages)

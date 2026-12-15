import { computed, effectScope, proxyRefs, type Ref, shallowRef, watch } from 'vue'

// 首次开启时才加载。保留图层参数，随工作台一起停止异步创建的监听器。
export function useLazyLayer<T extends object, M>(
  off: M,
  load: () => Promise<() => T>,
  switchOf: (layer: T) => Ref<M>,
) {
  const scope = effectScope()
  const instance = shallowRef<T>()
  const requested = shallowRef<M>(off)
  const error = shallowRef('')
  const active = computed({
    get: () => (instance.value ? switchOf(instance.value).value : requested.value),
    set: (value: M) => {
      if (instance.value) switchOf(instance.value).value = value
      else requested.value = value
    },
  })

  watch(requested, async (value, _, onCleanup) => {
    if (value === off) return
    let cancelled = false
    onCleanup(() => {
      cancelled = true
    })
    error.value = ''
    try {
      const create = await load()
      if (cancelled || !scope.active || requested.value !== value) return
      const layer = scope.run(create)
      if (!layer) return
      instance.value = layer
      switchOf(layer).value = value
    } catch (cause) {
      if (cancelled || !scope.active) return
      console.error('图层加载失败', cause)
      error.value = '图层加载失败，请重新开启。'
      requested.value = off
    }
  })

  return {
    active,
    error,
    layer: computed(() => instance.value && proxyRefs(instance.value)),
  }
}

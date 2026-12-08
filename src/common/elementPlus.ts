import { ElConfigProvider as ConfigProvider, ElSelect as Select } from 'element-plus'
import type { PropType } from 'vue'

// With exactOptionalPropertyTypes, Vue can expose Element Plus 2.14 prop
// descriptors as values when their validator explicitly includes undefined.
type ValueOf<T> = T extends { __epPropKey: true; type: PropType<infer V> } ? V : T
type PublicInstance<T extends { $props: object }> = Omit<T, '$props'> & {
  $props: { [K in keyof T['$props']]: ValueOf<T['$props'][K]> }
}

export const ElSelect = Select as unknown as new () => PublicInstance<InstanceType<typeof Select>>
export const ElConfigProvider = ConfigProvider as unknown as new () => PublicInstance<
  InstanceType<typeof ConfigProvider>
>

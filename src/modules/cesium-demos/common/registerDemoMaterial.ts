import { Material } from 'cesium'
// 自定义 MaterialProperty 通过类型名查找着色器。重复打开示例时只注册一次。
export function registerDemoMaterial(type: string, options: object) {
  const cache = (
    Material as unknown as {
      _materialCache: {
        getMaterial: (name: string) => unknown
        addMaterial: (name: string, options: object) => void
      }
    }
  )._materialCache
  if (!cache.getMaterial(type)) cache.addMaterial(type, options)
}

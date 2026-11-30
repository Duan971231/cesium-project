import type { StartDemo } from './demoTypes'

interface DemoEntry {
  id: string
  title: string
  only3D: boolean
  load: () => Promise<StartDemo>
}

function data(
  id: keyof typeof import('./dataDemos').dataDemos,
  title: string,
  only3D = false,
): DemoEntry {
  return { id, title, only3D, load: async () => (await import('./dataDemos')).dataDemos[id] }
}

function effect(
  id: keyof typeof import('./effectDemos').effectDemos,
  title: string,
  only3D = true,
): DemoEntry {
  return { id, title, only3D, load: async () => (await import('./effectDemos')).effectDemos[id] }
}

function analysis(
  id: keyof typeof import('./analysisDemos').analysisDemos,
  title: string,
  only3D = true,
): DemoEntry {
  return {
    id,
    title,
    only3D,
    load: async () => (await import('./analysisDemos')).analysisDemos[id],
  }
}

export const demoCatalog = [
  {
    title: '地图与数据',
    demos: [
      data('imagery', '影像叠加与排序'),
      data('terrain', '地形夸张', true),
      data('hexGrid', '六边形网格'),
      data('cluster', '点聚合'),
      data('czml', 'CZML 图层'),
      data('billboard', '动态图标与 GIF'),
    ],
  },
  {
    title: '模型与轨迹',
    demos: [
      data('model', 'glTF 模型与节点', true),
      data('tiles', '3D Tiles 建筑与属性', true),
      data('trajectory', '轨迹回放与跟随', true),
    ],
  },
  {
    title: '场景与材质',
    demos: [
      effect('geometry', '三维几何'),
      effect('flowingLine', '流动线'),
      effect('wall', '动态立墙'),
      effect('ripple', '扩散波纹'),
      effect('water', '动态水面'),
      effect('weather', '雨雪雾', false),
      effect('sweep', '圆形扫描'),
      effect('fire', '火焰粒子'),
      effect('frustum', '视锥体'),
      effect('background', '天空盒与背景'),
      effect('video', '视频纹理与实时流'),
    ],
  },
  {
    title: '空间分析',
    demos: [
      analysis('profile', '地形高程剖面'),
      analysis('viewshed', '地形可视域'),
      analysis('flood', '水位淹没范围'),
      analysis('excavation', '地形开挖'),
      analysis('sunlight', '太阳高度与日照', false),
      analysis('intersection', '多边形叠加分析', false),
    ],
  },
]

<script setup lang="ts">
const paths = {
  lab: 'M9 3h6m-5 0v6L4 19q-1 2 2 2h12q3 0 2-2L14 9V3M7 14q2-1 5 0t5 0',
  toolbar: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  fps: 'M3 19V5m0 14h18M6 14l4-5 4 3 6-8',
  vector: 'M6 6h12v12H6zM3 3h6v6H3zM15 15h6v6h-6z',
  close: 'M5 5l14 14M19 5 5 19',
  check: 'm4 12 5 5L20 6',
  undo: 'm9 5-6 6 6 6M3 11h11a6 6 0 0 1 6 6v2',
  globe:
    'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c2.2 2.4 3.25 5.4 3.25 9s-1.05 6.6-3.25 9c-2.2-2.4-3.25-5.4-3.25-9s1.05-6.6 3.25-9Z',
  home: 'm3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Zm6 11v-7h6v7',
  draw: 'm14 5 5 5M4 20l4.6-1 11.1-11a1.9 1.9 0 0 0 0-2.7l-1-1a1.9 1.9 0 0 0-2.7 0L5 15.4Z',
  point: 'M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 1 1 14 0Zm-5 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  line: 'm6 17 12-10M7 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0ZM21 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  polygon: 'm5 9 8-5 6 7-3 8H6ZM5 9h.01M13 4h.01M19 11h.01M16 19h.01M6 19h.01',
  layers: 'm12 3 9 5-9 5-9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5',
  terrain: 'm2 20 7-14 4 8 3-5 6 11ZM7 10l2 2 2-2',
  wind: 'M3 8h12a3 3 0 1 0-3-3M2 12h17a3 3 0 1 1-3 3M4 16h5a3 3 0 1 1-3 3',
  cloud: 'M6.5 18a4.5 4.5 0 1 1 .7-8.95A6 6 0 0 1 18.9 11 3.5 3.5 0 0 1 18.5 18Z',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  chevron: 'm6 9 6 6 6-6',
  grip: 'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',
  reset: 'M3 12a9 9 0 1 1 2.65 6.36M3 12V5m0 7h7',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  compass: 'm12 3 5 15-5-3-5 3Z',
  tools: 'M4 6h16M4 12h16M4 18h16M9 4v4m6 2v4m-5 2v4',
  trash: 'M4 7h16m-14 0 1 13h10l1-13M9 7V4h6v3m-5 4v5m4-5v5',
  camera:
    'M4 7h4l2-2h4l2 2h4a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1Zm11 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
} as const

defineProps<{ name: keyof typeof paths }>()
</script>

<template>
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.65"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path :d="paths[name]" />
  </svg>
</template>

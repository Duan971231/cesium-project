import { createRouter, createWebHistory } from 'vue-router'

import { loadGlobe, loadingGlobe } from './globe'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue'),
    },
    {
      path: '/globe',
      name: 'globe',
      component: loadGlobe,
    },
    {
      path: '/docs',
      name: 'docs',
      component: () => import('@/views/DocsView.vue'),
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundView.vue'),
    },
  ],
})

router.beforeEach((to, from) => {
  loadingGlobe.value = to.name === 'globe' && from.name !== 'globe'
  if (loadingGlobe.value) to.meta['globeStart'] = performance.now()
})

router.afterEach(() => {
  loadingGlobe.value = false
})
router.onError(() => {
  loadingGlobe.value = false
})

export default router

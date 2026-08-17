import { createRouter, createWebHistory } from 'vue-router'

import { useAuthStore } from '@/features/auth/stores/authStore'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/features/auth/views/LoginView.vue'),
      meta: { requiresAuth: false },
    },
    {
      path: '/',
      name: 'dashboard',
      component: () => import('@/features/telemetria/views/DashboardView.vue'),
      meta: { requiresAuth: true },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  const requiereAuth = to.meta.requiresAuth === true

  if (requiereAuth && !auth.estaAutenticado) return { name: 'login' }
  if (to.name === 'login' && auth.estaAutenticado) return { name: 'dashboard' }
  return true
})

export { router }

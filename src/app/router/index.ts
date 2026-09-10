import { createRouter, createWebHistory } from 'vue-router'

import type { RolUsuario } from '@/core/types/auth'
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
      path: '/restablecer-contrasena',
      name: 'restablecer-contrasena',
      component: () => import('@/features/auth/views/RestablecerContrasenaView.vue'),
      meta: { requiresAuth: false },
    },
    {
      path: '/',
      name: 'dashboard',
      component: () => import('@/features/telemetria/views/DashboardView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/dispositivos',
      name: 'dispositivos',
      component: () => import('@/features/telemetria/views/DispositivosView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/disponibilidad',
      name: 'disponibilidad',
      component: () => import('@/app/views/DisponibilidadPage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/cargas',
      name: 'cargas',
      component: () => import('@/app/views/CargasPage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/unifilar',
      name: 'unifilar',
      component: () => import('@/app/views/UnifilarPage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/layout',
      name: 'layout',
      component: () => import('@/features/telemetria/views/LayoutView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/perfil',
      name: 'perfil',
      component: () => import('@/features/auth/views/PerfilView.vue'),
      meta: { requiresAuth: true },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

function esRol(valor: unknown): valor is RolUsuario {
  return (
    valor === 'superadmin' ||
    valor === 'admin' ||
    valor === 'operador' ||
    valor === 'invitado' ||
    valor === 'invitado_global'
  )
}

function tieneRolRequerido(requerido: unknown, rol: RolUsuario | null): boolean {
  if (!Array.isArray(requerido)) return true
  const roles = requerido.filter(esRol)
  if (roles.length === 0) return true
  return rol !== null && roles.includes(rol)
}

router.beforeEach((to) => {
  const auth = useAuthStore()
  const requiereAuth = to.meta.requiresAuth === true

  if (requiereAuth && !auth.estaAutenticado) return { name: 'login' }
  if (requiereAuth && !tieneRolRequerido(to.meta.requiereRol, auth.rol))
    return { name: 'dashboard' }
  if (to.name === 'login' && auth.estaAutenticado) return { name: 'dashboard' }
  return true
})

export { router }

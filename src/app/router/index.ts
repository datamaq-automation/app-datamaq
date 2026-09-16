import { createRouter, createWebHistory } from 'vue-router'

import type { RolUsuario } from '@/core/types/auth'
import { useLogin } from '@/features/auth/composables/useLogin'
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
      component: () => import('@/app/views/DispositivosPage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/maquinas',
      name: 'maquinas',
      component: () => import('@/app/views/MaquinasPage.vue'),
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
    { path: '/layout', redirect: '/unifilar' },
    {
      path: '/perfil',
      name: 'perfil',
      component: () => import('@/features/auth/views/PerfilView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/suscripcion',
      name: 'suscripcion',
      component: () => import('@/app/views/SuscripcionPage.vue'),
      meta: { requiresAuth: true, requiereRol: ['superadmin', 'admin'] },
    },
    {
      path: '/soporte',
      name: 'soporte',
      component: () => import('@/features/copilot/views/CopilotView.vue'),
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

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  const requiereAuth = to.meta.requiresAuth === true

  const esModoInvitado =
    to.query.guest === 'true' ||
    to.query.guest === '1' ||
    to.query.demo === 'true' ||
    to.query.invitado === 'true' ||
    to.path === '/demo'

  if (esModoInvitado && !auth.estaAutenticado) {
    const { entrarComoInvitado } = useLogin()
    const exito = await entrarComoInvitado()
    if (exito) return { name: 'dashboard' }
  }

  if (requiereAuth && !auth.estaAutenticado) return { name: 'login' }
  if (requiereAuth && !tieneRolRequerido(to.meta.requiereRol, auth.rol))
    return { name: 'dashboard' }
  if (to.name === 'login' && auth.estaAutenticado) return { name: 'dashboard' }
  return true
})
router.onError((error, to) => {
  if (
    error.message.includes('Failed to fetch dynamically imported module') ||
    error.message.includes('Importing a module script failed') ||
    error.message.includes('error loading dynamically imported module')
  ) {
    window.location.href = to.fullPath
  }
})

export { router }

import { createRouter, createWebHistory } from 'vue-router'

import type { RolUsuario } from '@/core/types/auth'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { esUuid, useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { CLAVE_REINTENTO_CHUNK, manejarErrorModuloDinamico } from '@/app/router/errorModulos'
import ResolverRutaLegadaPage from '@/app/views/ResolverRutaLegadaPage.vue'
import { MARCA } from '@/shared/config/marca'

// Las tres rutas del Dashboard comparten un único import (y la misma instancia al cambiar de
// params: Vue Router reutiliza el componente, que observa `route.params`).
const DashboardView = () => import('@/features/telemetria/views/DashboardView.vue')
const CargasPage = () => import('@/app/views/CargasPage.vue')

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
    // Entradas sin planta en el path (y enlaces viejos con `?dispositivo=`/`?nodo=`): averiguan la
    // planta y redirigen a `/plantas/:plantaId/…` (specs/planta-y-seleccion-en-path.md).
    {
      path: '/',
      name: 'dashboard',
      component: ResolverRutaLegadaPage,
      props: { destino: 'dashboard' },
      meta: { requiresAuth: true },
    },
    {
      path: '/cargas',
      name: 'cargas-entrada-legacy',
      component: ResolverRutaLegadaPage,
      props: { destino: 'analisis-cargas' },
      meta: { requiresAuth: true },
    },
    {
      path: '/unifilar',
      name: 'unifilar-entrada',
      component: ResolverRutaLegadaPage,
      props: { destino: 'unifilar' },
      meta: { requiresAuth: true },
    },
    { path: '/layout', redirect: '/unifilar' },
    {
      path: '/plantas/:plantaId',
      name: 'planta',
      component: DashboardView,
      meta: { requiresAuth: true },
    },
    {
      path: '/plantas/:plantaId/dispositivos/:dispositivoId',
      name: 'dashboard-dispositivo',
      component: DashboardView,
      meta: { requiresAuth: true },
    },
    {
      path: '/plantas/:plantaId/nodos/:nodoId',
      name: 'dashboard-nodo',
      component: DashboardView,
      meta: { requiresAuth: true },
    },
    {
      path: '/plantas/:plantaId/analisis-cargas',
      name: 'cargas-planta-analisis',
      component: CargasPage,
      meta: { requiresAuth: true },
    },
    {
      path: '/plantas/:plantaId/dispositivos/:dispositivoId/analisis-cargas',
      name: 'cargas-dispositivo-analisis',
      component: CargasPage,
      meta: { requiresAuth: true },
    },
    {
      path: '/plantas/:plantaId/unifilar',
      name: 'unifilar',
      component: () => import('@/app/views/UnifilarPage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/plantas/:plantaId/facturas',
      name: 'facturas',
      component: () => import('@/app/views/FacturasPage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/modelo-negocio',
      name: 'modelo-negocio',
      component: () => import('@/features/modelo-negocio/views/ModeloNegocioView.vue'),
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
      name: 'maquinas-entrada',
      component: ResolverRutaLegadaPage,
      props: { destino: 'maquinas' },
      meta: { requiresAuth: true },
    },
    {
      path: '/plantas/:plantaId/maquinas',
      name: 'maquinas-planta',
      component: () => import('@/app/views/MaquinasPage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/perfil',
      name: 'perfil',
      component: () => import('@/features/auth/views/PerfilView.vue'),
      meta: { requiresAuth: true },
    },
    // Apagada por defecto: en producción el backend responde 503 hasta cargar OTP_HMAC_KEY en el VPS,
    // y la página usa los endpoints reales. Activar con VITE_FEATURE_CAMBIO_CONTRASENA=true.
    ...(import.meta.env.VITE_FEATURE_CAMBIO_CONTRASENA === 'true'
      ? [
          {
            path: '/perfil/cambiar-contrasena',
            name: 'cambiar-contrasena',
            component: () => import('@/features/perfil/pages/CambiarContraseñaPage.vue'),
            meta: { requiresAuth: true },
          },
        ]
      : []),
    // Oculta en el release (decisions/2026-10-31_suscripcion-oculta-en-release.md, #100). Se activa
    // con VITE_FEATURE_SUSCRIPCION=true. Mismo patrón que VITE_FEATURE_CAMBIO_CONTRASENA.
    ...(import.meta.env.VITE_FEATURE_SUSCRIPCION === 'true'
      ? [
          {
            path: '/suscripcion',
            name: 'suscripcion',
            component: () => import('@/app/views/SuscripcionPage.vue'),
            meta: { requiresAuth: true, requiereRol: ['superadmin', 'admin'] },
          },
        ]
      : []),
    {
      path: '/asistente',
      name: 'asistente',
      component: () => import('@/features/copilot/views/CopilotView.vue'),
      meta: { requiresAuth: true, layoutInmersivo: true },
    },
    {
      path: '/oauth/authorize',
      name: 'oauth-authorize',
      component: () => import('@/features/oauth/views/OAuthConsentView.vue'),
      meta: { requiresAuth: true },
    },
    { path: '/soporte', redirect: '/asistente' },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

function esRol(valor: unknown): valor is RolUsuario {
  return (
    valor === 'superadmin' || valor === 'admin' || valor === 'operador' || valor === 'solo_lectura'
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

  // Cierre por rol retirado: cualquier navegación termina en /login con el aviso (se muestra una vez).
  if (auth.avisoCierre) {
    const aviso = auth.consumirAvisoCierre()
    if (aviso && to.query.aviso !== aviso) return { name: 'login', query: { aviso } }
  }

  if (requiereAuth && !auth.estaAutenticado) {
    if (to.path === '/oauth/authorize' || to.name === 'oauth-authorize') {
      return { name: 'login', query: { redirect: to.fullPath } }
    }
    return { name: 'login' }
  }
  if (requiereAuth && MARCA.soloCooperativas && !auth.esCooperativa) {
    auth.cerrarSesion()
    return { name: 'login', query: { bloqueo: 'no_cooperativa' } }
  }
  if (requiereAuth && !tieneRolRequerido(to.meta.requiereRol, auth.rol))
    return { name: 'dashboard' }
  if (to.name === 'suscripcion' && auth.esCooperativa) return { name: 'dashboard' }
  // El backend solo acepta UUID de planta: con un slug en la URL y el catálogo sin cargar (entrada
  // en frío), se espera a cargarlo para que la vista resuelva el slug antes de su primer pedido
  // (`specs/slug-planta-entrada-en-frio.md`).
  const plantaIdRuta = to.params.plantaId
  if (requiereAuth && typeof plantaIdRuta === 'string' && plantaIdRuta && !esUuid(plantaIdRuta)) {
    const dispositivos = useDispositivosStore()
    if (!dispositivos.plantasCargadas) await dispositivos.cargarPlantas()
  }
  if (to.name === 'login' && auth.estaAutenticado) {
    if (MARCA.soloCooperativas && !auth.esCooperativa) {
      auth.cerrarSesion()
      return true
    }
    const redirect = to.query.redirect
    if (typeof redirect === 'string' && redirect.startsWith('/')) {
      return redirect
    }
    return { name: 'dashboard' }
  }
  return true
})
router.afterEach(() => {
  if (typeof sessionStorage !== 'undefined') {
    sessionStorage.removeItem(CLAVE_REINTENTO_CHUNK)
  }
})

router.onError((error, to) => {
  manejarErrorModuloDinamico(error, to?.fullPath)
})

export { router }

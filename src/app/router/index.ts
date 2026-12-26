import { createRouter, createWebHistory } from 'vue-router'

import type { RolUsuario } from '@/core/types/auth'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { esUuid, useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { CLAVE_REINTENTO_CHUNK, manejarErrorModuloDinamico } from '@/app/router/errorModulos'
import { vistaDeRol } from '@/app/vistasPorRol'
import ResolverRutaLegadaPage from '@/app/views/ResolverRutaLegadaPage.vue'
import { MARCA } from '@/shared/config/marca'
import { rutaInterna } from '@/shared/utils/rutaInterna'

// Las tres rutas del Dashboard comparten un único import (y la misma instancia al cambiar de
// params: Vue Router reutiliza el componente, que observa `route.params`).
const DashboardPage = () => import('@/app/views/DashboardPage.vue')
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
    // planta y redirigen a `/plantas/:plantaId/…` (specs/done/planta-y-seleccion-en-path.md).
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
      path: '/plantas',
      name: 'plantas',
      component: () => import('@/app/views/PlantasPage.vue'),
      meta: { requiresAuth: true, requiereRol: ['superadmin'] },
    },
    {
      path: '/plantas/:plantaId',
      name: 'planta',
      component: DashboardPage,
      meta: { requiresAuth: true },
    },
    {
      path: '/plantas/:plantaId/dispositivos/:dispositivoId',
      name: 'dashboard-dispositivo',
      component: DashboardPage,
      meta: { requiresAuth: true },
    },
    {
      path: '/plantas/:plantaId/nodos/:nodoId',
      name: 'dashboard-nodo',
      component: DashboardPage,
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
    {
      path: '/perfil/cambiar-contrasena',
      name: 'cambiar-contrasena',
      component: () => import('@/features/perfil/pages/CambiarContrasenaPage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/asistencia',
      name: 'asistencia',
      component: () => import('@/app/views/AsistenciaPage.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/asistencia/conversacion',
      redirect: ({ query: { planta_id, dispositivo_id } }) => ({
        name: 'asistencia',
        query: {
          ...(planta_id && { planta: planta_id }),
          ...(dispositivo_id && { dispositivo: dispositivo_id }),
        },
      }),
    },
    {
      path: '/asistencia/pedidos',
      name: 'asistencia-pedidos',
      component: () => import('@/app/views/AsistenciaPedidosPage.vue'),
      meta: { requiresAuth: true },
    },
    {
      // Es el enlace del correo de aviso: sin sesión, después del login vuelve al caso.
      path: '/asistencia/casos/:id',
      name: 'asistencia-caso',
      component: () => import('@/app/views/AsistenciaCasoPage.vue'),
      props: true,
      meta: { requiresAuth: true, volverTrasLogin: true },
    },
    {
      path: '/oauth/authorize',
      name: 'oauth-authorize',
      component: () => import('@/features/oauth/views/OAuthConsentView.vue'),
      meta: { requiresAuth: true },
    },
    { path: '/asistente', redirect: '/asistencia' },
    { path: '/soporte', redirect: '/asistencia' },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

function esRol(valor: unknown): valor is RolUsuario {
  return valor === 'superadmin' || valor === 'admin' || valor === 'operador'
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
    if (to.name === 'oauth-authorize' || to.meta.volverTrasLogin === true) {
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
  if (requiereAuth && vistaDeRol(auth.rol)?.rutasVedadas.includes(String(to.name)))
    return { name: 'dashboard' }
  // El backend solo acepta UUID de planta: con un slug en la URL y el catálogo sin cargar (entrada
  // en frío), se espera a cargarlo para que la vista resuelva el slug antes de su primer pedido
  // (`specs/done/slug-planta-entrada-en-frio.md`).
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
    return rutaInterna(to.query.redirect) ?? { name: 'dashboard' }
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

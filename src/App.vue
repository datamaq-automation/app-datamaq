<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useLogin } from '@/features/auth/composables/useLogin'
import { useAuthStore } from '@/features/auth/stores/authStore'
import PlanEstadoBadge from '@/features/auth/components/PlanEstadoBadge.vue'
import SelectorPlanta from '@/features/telemetria/components/SelectorPlanta.vue'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useThemeStore } from '@/app/stores/theme'
import { SITIO_URL } from '@/shared/config/constants'
import { MARCA } from '@/shared/config/marca'
import { useMenuDesplegable } from '@/shared/composables/useMenuDesplegable'
import BaseButton from '@/shared/ui/BaseButton.vue'
import ToastAviso from '@/shared/ui/ToastAviso.vue'
import VersionBadge from '@/shared/ui/VersionBadge.vue'

const auth = useAuthStore()
const dispositivosStore = useDispositivosStore()
const alertasStore = useAlertasStore()
const route = useRoute()
const router = useRouter()
const theme = useThemeStore()
const { cerrarSesion } = useLogin()
// Suscripción oculta en el release (#100): el enlace sigue al flag de la ruta (router/index.ts).
const suscripcionHabilitada = import.meta.env.VITE_FEATURE_SUSCRIPCION === 'true'

/** Planta de la ruta actual (`/plantas/:plantaId/…`), si la hay. */
const plantaRuta = computed(() => {
  const valor = route.params?.plantaId
  return typeof valor === 'string' && valor !== '' ? valor : null
})
const plantaActiva = computed(() => {
  if (dispositivosStore.plantas.length === 0) return null
  const deLaRuta = plantaRuta.value ? dispositivosStore.plantaPorSlugOId(plantaRuta.value) : null
  return deLaRuta ?? dispositivosStore.plantas[0] ?? null
})

/** Solo el superadmin, con acceso a todas las plantas, elige planta; el resto ve la planta activa como badge. */
const mostrarSelectorPlanta = computed(
  () => auth.esSuperAdmin && dispositivosStore.plantas.length > 1,
)

const menuMovilAbierto = ref(false)
const filtroBuzon = ref<'sin_leer' | 'historial'>('sin_leer')
const {
  abierto: menuCuentaAbierto,
  contenedorRef: menuCuentaRef,
  alternar: alternarMenuCuenta,
  cerrar: cerrarMenuCuenta,
} = useMenuDesplegable()

const {
  abierto: menuNotificacionesAbierto,
  contenedorRef: menuNotificacionesRef,
  alternar: alternarMenuNotificaciones,
  cerrar: cerrarMenuNotificaciones,
} = useMenuDesplegable()

interface EnlaceNav {
  to: string
  etiqueta: string
  dataTestMovil: string
  /** Nombres de ruta en los que el enlace se marca activo (las rutas con planta no se anidan). */
  rutas: string[]
}
// Los enlaces por planta mantienen la planta actual; sin planta en la ruta van a la entrada, que
// resuelve la planta activa (specs/planta-y-seleccion-en-path.md, D3).
const enlacesNav = computed<EnlaceNav[]>(() => {
  const base = plantaRuta.value ? `/plantas/${encodeURIComponent(plantaRuta.value)}` : null
  return [
    {
      to: base ?? '/',
      etiqueta: 'Dashboard',
      dataTestMovil: 'link-movil-dashboard',
      rutas: ['dashboard', 'planta', 'dashboard-dispositivo', 'dashboard-nodo'],
    },
    {
      to: '/dispositivos',
      etiqueta: 'Dispositivos',
      dataTestMovil: 'link-movil-dispositivos',
      rutas: ['dispositivos'],
    },
    {
      to: base ? `${base}/maquinas` : '/maquinas',
      etiqueta: 'Máquinas Registradas',
      dataTestMovil: 'link-movil-maquinas',
      rutas: ['maquinas-entrada', 'maquinas-planta'],
    },
    {
      to: base ? `${base}/analisis-cargas` : '/cargas',
      etiqueta: 'Desglose de Consumo',
      dataTestMovil: 'link-movil-cargas',
      rutas: ['cargas-entrada-legacy', 'cargas-planta-analisis', 'cargas-dispositivo-analisis'],
    },
    {
      to: base ? `${base}/unifilar` : '/unifilar',
      etiqueta: 'Unifilar',
      dataTestMovil: 'link-movil-unifilar',
      rutas: ['unifilar-entrada', 'unifilar'],
    },
    {
      to: base ? `${base}/facturas` : '/',
      etiqueta: 'Facturas',
      dataTestMovil: 'link-movil-facturas',
      rutas: ['facturas'],
    },
    {
      to: '/asistente',
      etiqueta: 'Asistente',
      dataTestMovil: 'link-movil-asistente',
      rutas: ['asistente'],
    },
  ]
})
function esEnlaceActivo(enlace: EnlaceNav): boolean {
  return typeof route.name === 'string' && enlace.rutas.includes(route.name)
}

function alternarMenuMovil(): void {
  menuMovilAbierto.value = !menuMovilAbierto.value
}

function cerrarMenuMovil(): void {
  menuMovilAbierto.value = false
}

function salirDesdeMenuCuenta(): void {
  cerrarMenuCuenta()
  cerrarSesion()
}

function salirDesdeMenuMovil(): void {
  cerrarMenuMovil()
  cerrarSesion()
}

function manejarKeydown(evento: KeyboardEvent): void {
  if (evento.key === 'Escape' && menuMovilAbierto.value) {
    cerrarMenuMovil()
  }
}

function seleccionarPlanta(plantaId: string): void {
  router.push({ name: 'planta', params: { plantaId } })
}

onMounted(() => {
  theme.aplicarAlDom()

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', manejarKeydown)
  }
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', manejarKeydown)
  }
})

watch(
  () => route.name,
  () => {
    cerrarMenuMovil()
  },
)

const mostrarCabecera = computed(() => {
  if (!auth.estaAutenticado) return false
  return route.name !== 'login'
})

const esRutaInmersiva = computed(() => Boolean(route.meta.layoutInmersivo))
</script>

<template>
  <div
    class="app-shell flex h-screen flex-col md:flex-row overflow-hidden bg-dm-bg-0 text-dm-text-0"
  >
    <a class="skip-link" href="#contenido-principal">Saltar al contenido principal</a>

    <!-- Sidebar Lateral Exclusivo para Desktop (md:flex) -->
    <aside
      v-if="mostrarCabecera"
      class="hidden md:flex md:w-64 flex-col justify-between border-r border-dm-text-0/10 bg-dm-surface-0/60 p-4 backdrop-blur-md shrink-0"
    >
      <div class="flex flex-col gap-6">
        <!-- Logo y Branding -->
        <a
          :href="SITIO_URL"
          class="inline-flex items-center gap-3 font-extrabold tracking-wide text-dm-text-0 no-underline px-2 py-1"
          :aria-label="`${MARCA.nombreCorto}, sitio institucional`"
        >
          <span
            class="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-dm-accent/15 text-dm-accent"
            aria-hidden="true"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="1.25em"
              height="1.25em"
              fill="currentColor"
              viewBox="0 0 16 16"
              focusable="false"
            >
              <path
                d="M0 3a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2zm9.5 5.5h-3a.5.5 0 0 0 0 1h3a.5.5 0 0 0 0-1m-6.354-.354a.5.5 0 1 0 .708.708l2-2a.5.5 0 0 0 0-.708l-2-2a.5.5 0 1 0-.708.708L4.793 6.5z"
              />
            </svg>
          </span>
          <span class="text-lg">{{ MARCA.nombreCorto }}</span>
        </a>

        <!-- Contexto de Organización y Planta -->
        <div class="flex flex-col gap-2">
          <span
            v-if="auth.contextoOrganizacion"
            data-test="badge-organizacion"
            class="flex w-full min-w-0 items-center gap-2 rounded-lg border border-dm-primary/30 bg-dm-primary/10 px-3 py-1.5 text-xs font-semibold text-dm-primary"
            :title="`Organización: ${auth.contextoOrganizacion}`"
          >
            <svg class="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill="currentColor">
              <path
                fill-rule="evenodd"
                d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z"
                clip-rule="evenodd"
              />
            </svg>
            <span class="min-w-0 truncate">{{ auth.contextoOrganizacion }}</span>
          </span>

          <SelectorPlanta
            v-if="mostrarSelectorPlanta"
            :plantas="dispositivosStore.plantas"
            :planta-activa-id="plantaActiva?.slug ?? null"
            data-test="selector-planta"
            @seleccionar="seleccionarPlanta"
          />

          <span
            v-else-if="plantaActiva"
            data-test="badge-planta-activa"
            class="inline-flex items-center gap-2 rounded-lg border border-dm-accent/30 bg-dm-accent/10 px-3 py-1.5 text-xs font-semibold text-dm-accent"
            :title="`Planta activa: ${plantaActiva.nombre}`"
          >
            <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path
                fill-rule="evenodd"
                d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                clip-rule="evenodd"
              />
            </svg>
            <span class="truncate">{{ plantaActiva.nombre }}</span>
          </span>
        </div>

        <!-- Navegación Principal Lateral -->
        <nav class="flex flex-col gap-1.5" aria-label="Navegación principal desktop">
          <RouterLink
            v-for="enlace in enlacesNav"
            :key="enlace.etiqueta"
            :to="enlace.to"
            class="flex items-center rounded-xl px-3 py-2.5 text-sm font-semibold text-dm-text-muted no-underline transition-colors hover:bg-dm-surface-1 hover:text-dm-text-0"
            :class="{ 'bg-dm-primary/10 text-dm-primary font-bold': esEnlaceActivo(enlace) }"
            :aria-current="esEnlaceActivo(enlace) ? 'page' : undefined"
          >
            {{ enlace.etiqueta }}
          </RouterLink>
        </nav>

        <!-- Soporte Técnico WhatsApp Desktop -->
        <a
          href="https://wa.me/541156297160"
          target="_blank"
          rel="noopener noreferrer"
          data-test="link-whatsapp-sidebar"
          class="flex items-center gap-2.5 rounded-xl border border-dm-text-0/10 bg-dm-surface-0/40 px-3 py-2 text-xs font-semibold text-dm-text-muted transition hover:bg-dm-surface-1 hover:text-dm-text-0 no-underline"
          title="Soporte Técnico WhatsApp (abre en nueva pestaña)"
        >
          <svg
            class="h-4 w-4 text-emerald-500 shrink-0"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"
            />
          </svg>
          <span class="truncate">Soporte Técnico WhatsApp</span>
        </a>
      </div>

      <!-- Pie de Sidebar: Notificaciones y Cuenta de Usuario -->
      <div class="flex flex-col gap-3 border-t border-dm-text-0/10 pt-4">
        <!-- Buzón de Notificaciones en Sidebar -->
        <div
          ref="menuNotificacionesRef"
          class="relative"
          @keydown.escape="cerrarMenuNotificaciones"
        >
          <button
            data-test="boton-notificaciones"
            type="button"
            class="flex w-full items-center justify-between rounded-xl border border-dm-text-0/15 bg-dm-surface-0/60 px-3 py-2 text-xs font-semibold text-dm-text-0 transition hover:bg-dm-surface-1 cursor-pointer"
            aria-label="Buzón de notificaciones"
            aria-haspopup="menu"
            :aria-expanded="menuNotificacionesAbierto"
            @click="alternarMenuNotificaciones"
          >
            <div class="flex items-center gap-2">
              <svg
                class="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
              <span>Notificaciones</span>
            </div>
            <span
              v-if="alertasStore.abiertas.length > 0"
              class="rounded-full bg-dm-danger px-2 py-0.5 text-[10px] font-bold text-white"
            >
              {{ alertasStore.abiertas.length > 9 ? '9+' : alertasStore.abiertas.length }}
            </span>
          </button>

          <!-- Panel Flotante de Notificaciones en Sidebar -->
          <div
            v-if="menuNotificacionesAbierto"
            data-test="menu-notificaciones-panel"
            role="menu"
            class="absolute bottom-full left-0 z-50 mb-2 w-full overflow-hidden rounded-xl border border-dm-text-0/10 bg-dm-surface-0 shadow-2xl backdrop-blur-xl"
          >
            <div class="flex flex-col border-b border-dm-text-0/10 bg-dm-surface-1/40 p-2 gap-1.5">
              <div class="flex items-center justify-between px-1">
                <span class="text-xs font-bold text-dm-text-0">Centro de Notificaciones</span>
                <span
                  class="rounded-full bg-dm-accent/15 px-2 py-0.5 text-[10px] font-semibold text-dm-accent"
                >
                  {{ alertasStore.abiertas.length }} pendientes
                </span>
              </div>
              <div class="flex rounded-lg bg-dm-surface-0 p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  class="flex-1 rounded-md py-1 text-center transition cursor-pointer"
                  :class="
                    filtroBuzon === 'sin_leer'
                      ? 'bg-dm-primary/15 text-dm-primary font-bold'
                      : 'text-dm-text-muted hover:text-dm-text-0'
                  "
                  @click="filtroBuzon = 'sin_leer'"
                >
                  Sin leer ({{ alertasStore.abiertas.length }})
                </button>
                <button
                  type="button"
                  class="flex-1 rounded-md py-1 text-center transition cursor-pointer"
                  :class="
                    filtroBuzon === 'historial'
                      ? 'bg-dm-primary/15 text-dm-primary font-bold'
                      : 'text-dm-text-muted hover:text-dm-text-0'
                  "
                  @click="filtroBuzon = 'historial'"
                >
                  Historial ({{ alertasStore.items.filter((a) => a.esta_resuelta).length }})
                </button>
              </div>
            </div>

            <div class="max-h-64 overflow-y-auto divide-y divide-dm-text-0/5">
              <!-- Vista Pestaña Sin Leer -->
              <template v-if="filtroBuzon === 'sin_leer'">
                <template v-if="alertasStore.abiertas.length > 0">
                  <div
                    v-for="alerta in alertasStore.abiertas.slice(0, 6)"
                    :key="alerta.id"
                    class="flex items-start justify-between p-3 text-xs transition-colors hover:bg-dm-surface-1/50 gap-2"
                  >
                    <div class="flex-1 min-w-0">
                      <div class="flex items-center justify-between font-semibold text-dm-text-0">
                        <span class="truncate">{{ alerta.mensaje }}</span>
                        <span class="ml-2 text-[10px] text-dm-text-muted shrink-0">{{
                          alerta.severidad
                        }}</span>
                      </div>
                      <div class="mt-1 text-[11px] text-dm-text-muted">
                        {{
                          new Date(alerta.disparada_en).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: false,
                          })
                        }}
                      </div>
                    </div>
                    <button
                      data-test="boton-marcar-leida"
                      type="button"
                      class="rounded-lg p-1 text-dm-accent transition hover:bg-dm-accent/10 active:scale-95 cursor-pointer shrink-0"
                      title="Marcar como leída"
                      @click.stop="alertasStore.resolver(alerta.id)"
                    >
                      <svg
                        class="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        stroke-width="2"
                      >
                        <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </button>
                  </div>
                </template>
                <div v-else class="p-4 text-center text-xs text-dm-text-muted">
                  🔔 No hay notificaciones pendientes.
                </div>
              </template>

              <!-- Vista Pestaña Historial (Resueltas) -->
              <template v-else>
                <template v-if="alertasStore.items.filter((a) => a.esta_resuelta).length > 0">
                  <div
                    v-for="alerta in alertasStore.items.filter((a) => a.esta_resuelta).slice(0, 6)"
                    :key="alerta.id"
                    class="p-3 text-xs opacity-75 hover:opacity-100 transition-opacity"
                  >
                    <div class="flex items-center justify-between font-semibold text-dm-text-0">
                      <span class="truncate line-through">{{ alerta.mensaje }}</span>
                      <span class="ml-2 text-[10px] text-dm-success font-medium shrink-0"
                        >Resuelta</span
                      >
                    </div>
                    <div class="mt-1 text-[11px] text-dm-text-muted">
                      {{
                        alerta.resuelta_en
                          ? new Date(alerta.resuelta_en).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                              hour12: false,
                            })
                          : 'Resuelta'
                      }}
                    </div>
                  </div>
                </template>
                <div v-else class="p-4 text-center text-xs text-dm-text-muted">
                  📋 Sin historial de notificaciones resueltas.
                </div>
              </template>
            </div>
          </div>
        </div>

        <PlanEstadoBadge class="mb-2" />

        <!-- Menú desplegable de Cuenta en Sidebar -->
        <div ref="menuCuentaRef" class="relative" @keydown.escape="cerrarMenuCuenta">
          <button
            data-test="boton-menu-cuenta"
            type="button"
            class="flex w-full items-center justify-between rounded-xl border border-dm-text-0/15 bg-dm-surface-0/60 px-3 py-2 text-xs font-semibold text-dm-text-0 transition hover:bg-dm-surface-1 cursor-pointer"
            aria-label="Cuenta"
            aria-haspopup="menu"
            :aria-expanded="menuCuentaAbierto"
            @click="alternarMenuCuenta"
          >
            <div class="flex items-center gap-2">
              <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fill-rule="evenodd"
                  d="M10 9a4 4 0 100-8 4 4 0 000 8zm-7 9a7 7 0 1114 0H3z"
                  clip-rule="evenodd"
                />
              </svg>
              <span>Mi Cuenta</span>
            </div>
            <svg class="h-3.5 w-3.5 opacity-60" viewBox="0 0 20 20" fill="currentColor">
              <path
                fill-rule="evenodd"
                d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z"
                clip-rule="evenodd"
              />
            </svg>
          </button>

          <div
            v-if="menuCuentaAbierto"
            data-test="menu-cuenta-panel"
            role="menu"
            class="absolute bottom-full left-0 z-50 mb-2 w-full overflow-hidden rounded-xl border border-dm-text-0/10 bg-dm-surface-0 shadow-xl backdrop-blur-xl"
          >
            <RouterLink
              to="/perfil"
              role="menuitem"
              class="flex w-full items-center px-3 py-2.5 text-left text-xs font-semibold text-dm-text-0 no-underline transition-colors hover:bg-dm-surface-2"
              @click="cerrarMenuCuenta"
            >
              Mi cuenta
            </RouterLink>
            <RouterLink
              v-if="auth.esAdmin && !auth.esCooperativa && suscripcionHabilitada"
              to="/suscripcion"
              role="menuitem"
              class="flex w-full items-center px-3 py-2.5 text-left text-xs font-semibold text-dm-text-0 no-underline transition-colors hover:bg-dm-surface-2"
              @click="cerrarMenuCuenta"
            >
              Facturación
            </RouterLink>
            <button
              data-test="boton-tema"
              type="button"
              role="menuitem"
              class="flex w-full items-center justify-between px-3 py-2.5 text-left text-xs font-semibold text-dm-text-0 transition-colors hover:bg-dm-surface-2 cursor-pointer"
              :title="theme.esOscuro ? 'Modo claro (Industrial Light)' : 'Modo oscuro (Dark SCADA)'"
              @click="theme.alternarTema"
            >
              <span>{{ theme.esOscuro ? 'Modo claro' : 'Modo oscuro' }}</span>
              <svg
                v-if="theme.esOscuro"
                class="h-4 w-4 text-amber-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                />
              </svg>
              <svg
                v-else
                class="h-4 w-4 text-sky-600"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                stroke-width="2"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
                />
              </svg>
            </button>
            <button
              data-test="boton-salir"
              type="button"
              role="menuitem"
              class="flex w-full items-center px-3 py-2.5 text-left text-xs font-semibold text-dm-text-0 transition-colors hover:bg-dm-surface-2 cursor-pointer border-t border-dm-text-0/10"
              @click="salirDesdeMenuCuenta"
            >
              Salir
            </button>
          </div>
        </div>
      </div>
    </aside>

    <!-- Header Compacto Exclusivo para Móvil (md:hidden) -->
    <header
      v-if="mostrarCabecera && !esRutaInmersiva"
      class="app-header sticky top-0 z-40 border-b border-dm-text-0/10 bg-dm-bg-0/80 backdrop-blur-md md:hidden"
    >
      <div class="flex min-h-14 items-center justify-between px-4">
        <a
          :href="SITIO_URL"
          class="inline-flex items-center gap-2 font-extrabold tracking-wide text-dm-text-0 no-underline"
        >
          <span
            class="inline-flex h-8 w-8 items-center justify-center rounded-full bg-dm-accent/15 text-dm-accent"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="1em"
              height="1em"
              fill="currentColor"
              viewBox="0 0 16 16"
            >
              <path
                d="M0 3a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2zm9.5 5.5h-3a.5.5 0 0 0 0 1h3a.5.5 0 0 0 0-1m-6.354-.354a.5.5 0 1 0 .708.708l2-2a.5.5 0 0 0 0-.708l-2-2a.5.5 0 1 0-.708.708L4.793 6.5z"
              />
            </svg>
          </span>
          <span>{{ MARCA.nombreCorto }}</span>
        </a>

        <div class="flex items-center gap-2">
          <button
            data-test="boton-menu-movil"
            type="button"
            class="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-dm-text-0/15 bg-dm-surface-0/60 text-dm-text-0 transition-all duration-200 ease-out hover:bg-dm-surface-1 active:scale-95 md:hidden cursor-pointer touch-manipulation"
            :aria-label="menuMovilAbierto ? 'Cerrar menú' : 'Abrir menú'"
            :aria-expanded="menuMovilAbierto ? 'true' : 'false'"
            aria-controls="menu-movil"
            @click="alternarMenuMovil"
          >
            <div class="flex h-3.5 w-4 flex-col justify-between" aria-hidden="true">
              <span
                class="h-0.5 w-full rounded-full bg-current transition-transform duration-300 ease-out origin-center"
                :class="{ 'translate-y-1.5 rotate-45': menuMovilAbierto }"
              />
              <span
                class="h-0.5 w-full rounded-full bg-current transition-opacity duration-200 ease-out"
                :class="{ 'opacity-0': menuMovilAbierto }"
              />
              <span
                class="h-0.5 w-full rounded-full bg-current transition-transform duration-300 ease-out origin-center"
                :class="{ '-translate-y-1.5 -rotate-45': menuMovilAbierto }"
              />
            </div>
          </button>
        </div>
      </div>

      <!-- Backdrop Móvil -->
      <Transition
        enter-active-class="transition-opacity duration-300 ease-out"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition-opacity duration-200 ease-in"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div
          v-if="menuMovilAbierto"
          data-test="backdrop-menu-movil"
          class="fixed inset-0 top-14 z-40 bg-dm-bg-0/60 backdrop-blur-xs md:hidden cursor-pointer"
          aria-hidden="true"
          @click="cerrarMenuMovil"
        />
      </Transition>

      <!-- Menu Desplegable Móvil -->
      <Transition
        enter-active-class="transition duration-350 ease-out"
        enter-from-class="opacity-0 -translate-y-3 scale-[0.98]"
        enter-to-class="opacity-100 translate-y-0 scale-100"
        leave-active-class="transition duration-250 ease-in"
        leave-from-class="opacity-100 translate-y-0 scale-100"
        leave-to-class="opacity-0 -translate-y-3 scale-[0.98]"
      >
        <div
          v-if="menuMovilAbierto"
          id="menu-movil"
          data-test="panel-menu-movil"
          class="absolute top-full inset-x-0 z-50 border-b border-dm-text-0/10 bg-dm-bg-0/98 px-4 py-4 shadow-2xl backdrop-blur-xl md:hidden"
        >
          <div
            v-if="auth.contextoOrganizacion"
            class="mb-3 flex items-center gap-2 rounded-lg border border-dm-primary/30 bg-dm-primary/10 px-3 py-2 text-xs font-semibold text-dm-primary"
          >
            <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path
                fill-rule="evenodd"
                d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z"
                clip-rule="evenodd"
              />
            </svg>
            <span>{{ auth.contextoOrganizacion }}</span>
          </div>

          <SelectorPlanta
            v-if="mostrarSelectorPlanta"
            :plantas="dispositivosStore.plantas"
            :planta-activa-id="plantaActiva?.slug ?? null"
            id-select="selector-planta-movil"
            data-test="selector-planta-movil"
            class="mb-3"
            @seleccionar="seleccionarPlanta"
          />

          <span
            v-else-if="plantaActiva"
            data-test="badge-planta-activa-movil"
            class="mb-3 inline-flex items-center gap-2 rounded-lg border border-dm-accent/30 bg-dm-accent/10 px-3 py-1.5 text-xs font-semibold text-dm-accent"
            :title="`Planta activa: ${plantaActiva.nombre}`"
          >
            <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path
                fill-rule="evenodd"
                d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z"
                clip-rule="evenodd"
              />
            </svg>
            <span class="truncate">{{ plantaActiva.nombre }}</span>
          </span>

          <nav class="flex flex-col gap-2" aria-label="Navegación móvil">
            <RouterLink
              v-for="enlace in enlacesNav"
              :key="enlace.etiqueta"
              :to="enlace.to"
              :data-test="enlace.dataTestMovil"
              class="flex items-center rounded-lg px-3 py-2.5 text-base font-semibold text-dm-text-muted no-underline transition-colors hover:bg-dm-surface-1 hover:text-dm-text-0"
              @click="cerrarMenuMovil"
            >
              {{ enlace.etiqueta }}
            </RouterLink>
          </nav>

          <div class="mt-3 flex flex-col gap-2 border-t border-dm-text-0/10 pt-3">
            <!-- Soporte Técnico WhatsApp Móvil -->
            <a
              href="https://wa.me/541156297160"
              target="_blank"
              rel="noopener noreferrer"
              data-test="link-whatsapp-movil"
              class="flex items-center gap-2.5 rounded-lg border border-dm-text-0/10 bg-dm-surface-0/40 px-3 py-2.5 text-base font-semibold text-dm-text-muted transition-colors hover:bg-dm-surface-1 hover:text-dm-text-0 no-underline"
              @click="cerrarMenuMovil"
            >
              <svg
                class="h-5 w-5 text-emerald-500 shrink-0"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path
                  d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"
                />
              </svg>
              <span>Soporte Técnico WhatsApp</span>
            </a>

            <RouterLink
              to="/perfil"
              data-test="link-movil-perfil"
              class="flex items-center rounded-lg px-3 py-2.5 text-base font-semibold text-dm-text-muted no-underline transition-colors hover:bg-dm-surface-1 hover:text-dm-text-0"
              @click="cerrarMenuMovil"
            >
              Mi cuenta
            </RouterLink>
            <BaseButton
              data-test="boton-salir-movil"
              variante="secundario"
              class="w-full justify-center"
              @click="salirDesdeMenuMovil"
            >
              Salir
            </BaseButton>
          </div>
        </div>
      </Transition>
    </header>

    <!-- Área Principal de Contenido -->
    <div class="flex flex-1 flex-col overflow-hidden min-w-0">
      <main
        id="contenido-principal"
        class="flex-1"
        :class="esRutaInmersiva ? 'flex flex-col overflow-hidden p-0' : 'overflow-y-auto'"
      >
        <RouterView />
      </main>
      <footer
        v-if="!esRutaInmersiva"
        class="app-footer border-t border-dm-text-0/10 bg-dm-bg-0/95 py-3 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-3"
      >
        <div class="mx-auto max-w-7xl px-4 text-center">
          <p class="text-xs text-dm-text-muted">
            <span class="font-bold text-dm-text-0">{{ MARCA.nombreCorto }}</span>
            <span class="opacity-60"> · © 2026</span>
          </p>
        </div>
      </footer>
    </div>
    <VersionBadge />
    <ToastAviso />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import PanelAsistencia from '@/features/asistencia/components/PanelAsistencia.vue'
import { useLogin } from '@/features/auth/composables/useLogin'
import { useAuthStore } from '@/features/auth/stores/authStore'
import ModalInactividad from '@/features/auth/components/ModalInactividad.vue'
import PlanEstadoBadge from '@/features/auth/components/PlanEstadoBadge.vue'
import NormativeCriteriaModal from '@/features/telemetria/components/NormativeCriteriaModal.vue'
import SelectorPlanta from '@/features/telemetria/components/SelectorPlanta.vue'
import SgeDocumentationModal from '@/features/telemetria/components/SgeDocumentationModal.vue'
import { useAlertasStore } from '@/features/telemetria/stores/alertas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import AppBuzonNotificaciones from '@/app/components/AppBuzonNotificaciones.vue'
import type { IdDocumento } from '@/app/documentos'
import AppHeaderMovil from '@/app/components/AppHeaderMovil.vue'
import AppMenuCuenta from '@/app/components/AppMenuCuenta.vue'
import { usePanelAsistencia } from '@/app/composables/usePanelAsistencia'
import { construirEnlacesNav, esEnlaceNavActivo, type EnlaceNav } from '@/app/navegacionApp'
import { vistaDeRol } from '@/app/vistasPorRol'
import { useThemeStore } from '@/app/stores/theme'
import { SITIO_URL, URL_WHATSAPP_SOPORTE } from '@/shared/config/constants'
import { MARCA } from '@/shared/config/marca'
import ToastAviso from '@/shared/ui/ToastAviso.vue'
import VersionBadge from '@/shared/ui/VersionBadge.vue'
import { obtenerVersion, urlCodigoFuente } from '@/shared/utils/version'

const auth = useAuthStore()
const dispositivosStore = useDispositivosStore()
const route = useRoute()
const router = useRouter()
const theme = useThemeStore()
const { cerrarSesion } = useLogin()
// Las alarmas se piden al entrar, en cualquier pantalla: por el enlace en vivo solo llegan las nuevas.
const alertas = useAlertasStore()
watch(
  () => auth.estaAutenticado,
  (autenticado) => {
    if (autenticado) void alertas.cargar(undefined, true)
  },
  { immediate: true },
)
const { panelVisible, contextoPanel } = usePanelAsistencia()
const enlaceCodigoFuente = urlCodigoFuente(obtenerVersion().version)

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
const documentoAbierto = ref<IdDocumento | null>(null)

function abrirDocumento(documento: IdDocumento): void {
  cerrarMenuMovil()
  documentoAbierto.value = documento
}

const vistaRol = computed(() => vistaDeRol(auth.rol))
const enlacesNav = computed<EnlaceNav[]>(() =>
  construirEnlacesNav(plantaRuta.value, plantaActiva.value?.slug ?? null, vistaRol.value),
)
function esEnlaceActivo(enlace: EnlaceNav): boolean {
  return esEnlaceNavActivo(route.name, enlace)
}

function alternarMenuMovil(): void {
  menuMovilAbierto.value = !menuMovilAbierto.value
}

function cerrarMenuMovil(): void {
  menuMovilAbierto.value = false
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
            class="flex items-center rounded-xl border-l-4 px-3 py-2.5 text-sm no-underline transition-colors hover:bg-dm-surface-1"
            :class="
              esEnlaceActivo(enlace)
                ? 'border-dm-primary bg-dm-primary/15 font-bold text-dm-primary'
                : 'border-transparent font-semibold text-dm-text-muted hover:text-dm-text-0'
            "
            :aria-current="esEnlaceActivo(enlace) ? 'page' : undefined"
          >
            {{ enlace.etiqueta }}
          </RouterLink>
        </nav>

        <!-- Soporte Técnico WhatsApp Desktop; con el chat a la vista, está dentro del panel -->
        <a
          v-if="!panelVisible"
          :href="URL_WHATSAPP_SOPORTE"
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
        <AppBuzonNotificaciones />

        <PlanEstadoBadge class="mb-2" />

        <AppMenuCuenta
          :nombre-rol="vistaRol?.nombre"
          @salir="cerrarSesion"
          @abrir-documento="abrirDocumento"
        />
      </div>
    </aside>

    <AppHeaderMovil
      v-if="mostrarCabecera"
      :alarmas="alertas.abiertas.length"
      :nombre-rol="vistaRol?.nombre"
      :abierto="menuMovilAbierto"
      :contexto-organizacion="auth.contextoOrganizacion"
      :mostrar-selector-planta="mostrarSelectorPlanta"
      :plantas="dispositivosStore.plantas"
      :planta-activa="plantaActiva"
      :enlaces-nav="enlacesNav"
      :ruta-actual="route.name"
      @alternar="alternarMenuMovil"
      @cerrar="cerrarMenuMovil"
      @salir="salirDesdeMenuMovil"
      @abrir-documento="abrirDocumento"
      @seleccionar-planta="seleccionarPlanta"
    />

    <!-- Área Principal de Contenido -->
    <div class="flex flex-1 flex-col overflow-hidden min-w-0">
      <!-- Con el chat, espacio al final para que su botón no tape el último control. -->
      <main
        id="contenido-principal"
        class="flex-1 overflow-y-auto"
        :class="{ 'pb-20': panelVisible }"
      >
        <RouterView />
      </main>
      <footer
        class="app-footer border-t border-dm-text-0/10 bg-dm-bg-0/95 py-3 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-3"
      >
        <div class="mx-auto max-w-7xl px-4 text-center">
          <p class="text-xs text-dm-text-muted">
            <span class="font-bold text-dm-text-0">{{ MARCA.nombreCorto }}</span>
            <span> · © 2026 · </span>
            <a
              data-testid="enlace-codigo-fuente"
              :href="enlaceCodigoFuente"
              target="_blank"
              rel="noopener noreferrer"
              class="underline-offset-2 hover:underline"
              >Código fuente (AGPL)</a
            >
          </p>
        </div>
      </footer>
    </div>
    <PanelAsistencia v-if="panelVisible" :contexto="contextoPanel" />
    <VersionBadge />
    <ToastAviso />
    <template v-if="auth.estaAutenticado">
      <SgeDocumentationModal
        :abierto="documentoAbierto === 'guias'"
        @cerrar="documentoAbierto = null"
      />
      <NormativeCriteriaModal
        :abierto="documentoAbierto === 'normativas'"
        @cerrar="documentoAbierto = null"
      />
    </template>
    <ModalInactividad v-if="auth.estaAutenticado" />
  </div>
</template>

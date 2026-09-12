<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { useLogin } from '@/features/auth/composables/useLogin'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { useThemeStore } from '@/app/stores/theme'
import { SITIO_URL } from '@/shared/config/constants'
import { useMenuDesplegable } from '@/shared/composables/useMenuDesplegable'
import BaseButton from '@/shared/ui/BaseButton.vue'
import VersionBadge from '@/shared/ui/VersionBadge.vue'

const auth = useAuthStore()
const route = useRoute()
const theme = useThemeStore()
const { cerrarSesion } = useLogin()

const menuMovilAbierto = ref(false)
const {
  abierto: menuCuentaAbierto,
  contenedorRef: menuCuentaRef,
  alternar: alternarMenuCuenta,
  cerrar: cerrarMenuCuenta,
} = useMenuDesplegable()

interface EnlaceNav {
  to: string
  etiqueta: string
  dataTestMovil: string
}

const enlacesNav: EnlaceNav[] = [
  { to: '/', etiqueta: 'Dashboard', dataTestMovil: 'link-movil-dashboard' },
  { to: '/dispositivos', etiqueta: 'Dispositivos', dataTestMovil: 'link-movil-dispositivos' },
  { to: '/maquinas', etiqueta: 'Máquinas', dataTestMovil: 'link-movil-maquinas' },
  { to: '/cargas', etiqueta: 'Cargas', dataTestMovil: 'link-movil-cargas' },
  { to: '/unifilar', etiqueta: 'Unifilar', dataTestMovil: 'link-movil-unifilar' },
]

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
  <div class="app-shell flex h-screen flex-col overflow-hidden bg-dm-bg-0 text-dm-text-0">
    <a class="skip-link" href="#contenido-principal">Saltar al contenido principal</a>
    <header
      v-if="mostrarCabecera"
      class="app-header sticky top-0 z-40 border-b border-dm-text-0/10 bg-dm-bg-0/80 backdrop-blur-md"
    >
      <div
        class="mx-auto flex min-h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:min-h-16 sm:gap-4 sm:px-4"
      >
        <a
          :href="SITIO_URL"
          class="inline-flex items-center gap-2 font-extrabold tracking-wide text-dm-text-0 no-underline"
          aria-label="DataMaq, sitio institucional"
        >
          <span
            class="inline-flex h-10 w-10 items-center justify-center rounded-full bg-dm-accent/15 text-dm-accent"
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
          <span>DataMaq</span>
        </a>
        <nav class="hidden md:flex items-center gap-4" aria-label="Navegación principal">
          <RouterLink
            v-for="enlace in enlacesNav"
            :key="enlace.to"
            :to="enlace.to"
            class="text-sm font-semibold text-dm-text-muted no-underline hover:text-dm-text-0"
          >
            {{ enlace.etiqueta }}
          </RouterLink>
        </nav>
        <div class="flex items-center gap-2">
          <!-- Contexto de Organización / Multi-Tenancy (Claim org) -->
          <span
            v-if="auth.contextoOrganizacion"
            data-test="badge-organizacion"
            class="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-dm-primary/30 bg-dm-primary/10 px-2.5 py-1 text-xs font-semibold text-dm-primary"
            :title="`Organización: ${auth.contextoOrganizacion}`"
          >
            <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
              <path
                fill-rule="evenodd"
                d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z"
                clip-rule="evenodd"
              />
            </svg>
            <span>{{ auth.contextoOrganizacion }}</span>
          </span>

          <!-- Switch de Tema Dual (Claro IRAM / Oscuro SCADA) -->
          <button
            data-test="boton-tema"
            type="button"
            class="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-dm-text-0/15 bg-dm-surface-0/60 text-dm-text-0 transition hover:bg-dm-surface-1 cursor-pointer"
            :aria-label="theme.esOscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
            :title="theme.esOscuro ? 'Modo claro (Industrial Light)' : 'Modo oscuro (Dark SCADA)'"
            @click="theme.alternarTema"
          >
            <!-- Icono Sol para modo oscuro -->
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
            <!-- Icono Luna para modo claro -->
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

          <div
            ref="menuCuentaRef"
            class="relative hidden md:block"
            @keydown.escape="cerrarMenuCuenta"
          >
            <button
              data-test="boton-menu-cuenta"
              type="button"
              class="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-dm-text-0/15 bg-dm-surface-0/60 text-dm-text-0 transition hover:bg-dm-surface-1 cursor-pointer"
              aria-label="Cuenta"
              aria-haspopup="menu"
              :aria-expanded="menuCuentaAbierto"
              @click="alternarMenuCuenta"
            >
              <svg class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fill-rule="evenodd"
                  d="M10 9a4 4 0 100-8 4 4 0 000 8zm-7 9a7 7 0 1114 0H3z"
                  clip-rule="evenodd"
                />
              </svg>
            </button>

            <div
              v-if="menuCuentaAbierto"
              data-test="menu-cuenta-panel"
              role="menu"
              class="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-xl border border-dm-text-0/10 bg-dm-surface-0 shadow-lg backdrop-blur"
            >
              <RouterLink
                to="/perfil"
                role="menuitem"
                class="flex w-full items-center px-3 py-2.5 text-left text-xs font-semibold text-dm-text-0 no-underline transition-colors hover:bg-dm-surface-2"
                @click="cerrarMenuCuenta"
              >
                Mi cuenta
              </RouterLink>
              <button
                data-test="boton-salir"
                type="button"
                role="menuitem"
                class="flex w-full items-center px-3 py-2.5 text-left text-xs font-semibold text-dm-text-0 transition-colors hover:bg-dm-surface-2 cursor-pointer"
                @click="salirDesdeMenuCuenta"
              >
                Salir
              </button>
            </div>
          </div>

          <!-- Botón Menú Hamburguesa Móvil con Morphing Icon (md:hidden) -->
          <button
            data-test="boton-menu-movil"
            type="button"
            class="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-dm-text-0/15 bg-dm-surface-0/60 text-dm-text-0 transition-all duration-200 ease-out hover:bg-dm-surface-1 active:scale-95 md:hidden cursor-pointer touch-manipulation"
            :aria-label="
              menuMovilAbierto ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'
            "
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

      <!-- Telón Backdrop Semitransparente con Blur (Evita layout shift y cierra al tocar fuera) -->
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
          class="fixed inset-0 top-14 sm:top-16 z-40 bg-dm-bg-0/60 backdrop-blur-xs md:hidden cursor-pointer"
          aria-hidden="true"
          @click="cerrarMenuMovil"
        />
      </Transition>

      <!-- Panel Overlay Flotante de Navegación Móvil (Sin desplazar el contenido de la app) -->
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
            data-test="badge-organizacion-movil"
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

          <nav class="flex flex-col gap-2" aria-label="Navegación móvil">
            <RouterLink
              v-for="enlace in enlacesNav"
              :key="enlace.to"
              :to="enlace.to"
              :data-test="enlace.dataTestMovil"
              class="flex items-center rounded-lg px-3 py-2.5 text-base font-semibold text-dm-text-muted no-underline transition-colors hover:bg-dm-surface-1 hover:text-dm-text-0 active:scale-[0.99]"
              @click="cerrarMenuMovil"
            >
              {{ enlace.etiqueta }}
            </RouterLink>
          </nav>

          <div class="mt-3 flex flex-col gap-2 border-t border-dm-text-0/10 pt-3">
            <RouterLink
              to="/perfil"
              data-test="link-movil-perfil"
              class="flex items-center rounded-lg px-3 py-2.5 text-base font-semibold text-dm-text-muted no-underline transition-colors hover:bg-dm-surface-1 hover:text-dm-text-0 active:scale-[0.99]"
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
    <main id="contenido-principal" class="flex-1 overflow-y-auto">
      <RouterView />
    </main>
    <footer class="app-footer border-t border-dm-text-0/10 bg-dm-bg-0/95 py-2">
      <div class="mx-auto max-w-7xl px-4 text-center">
        <p class="text-xs text-dm-text-muted">
          <span class="font-bold text-dm-text-0">DataMaq</span>
          <span class="opacity-60"> · © 2026</span>
        </p>
      </div>
    </footer>
    <VersionBadge />
  </div>
</template>

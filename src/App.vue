<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { useLogin } from '@/features/auth/composables/useLogin'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { SITIO_URL } from '@/shared/config/constants'
import BaseButton from '@/shared/ui/BaseButton.vue'
import VersionBadge from '@/shared/ui/VersionBadge.vue'

const auth = useAuthStore()
const route = useRoute()
const { cerrarSesion } = useLogin()

const tema = ref<'dark' | 'light'>('dark')
const menuMovilAbierto = ref(false)

function aplicarTema(nuevoTema: 'dark' | 'light'): void {
  tema.value = nuevoTema
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', nuevoTema)
  }
  try {
    localStorage.setItem('datamaq_theme', nuevoTema)
  } catch {
    // ignorar en entornos sin localStorage
  }
}

function alternarTema(): void {
  aplicarTema(tema.value === 'dark' ? 'light' : 'dark')
}

function alternarMenuMovil(): void {
  menuMovilAbierto.value = !menuMovilAbierto.value
}

function cerrarMenuMovil(): void {
  menuMovilAbierto.value = false
}

function manejarKeydown(evento: KeyboardEvent): void {
  if (evento.key === 'Escape' && menuMovilAbierto.value) {
    cerrarMenuMovil()
  }
}

onMounted(() => {
  try {
    const guardado = localStorage.getItem('datamaq_theme') as 'dark' | 'light' | null
    if (guardado === 'light' || guardado === 'dark') {
      aplicarTema(guardado)
    }
  } catch {
    // ignorar
  }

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
  return route.name === 'dashboard' || route.name === 'dispositivos' || route.name === 'perfil'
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
            ◆
          </span>
          <span>DataMaq</span>
        </a>
        <nav class="hidden md:flex items-center gap-4" aria-label="Navegación principal">
          <RouterLink
            to="/"
            class="text-sm font-semibold text-dm-text-muted no-underline hover:text-dm-text-0"
          >
            Dashboard
          </RouterLink>
          <RouterLink
            to="/dispositivos"
            class="text-sm font-semibold text-dm-text-muted no-underline hover:text-dm-text-0"
          >
            Dispositivos
          </RouterLink>
          <RouterLink
            to="/unifilar"
            class="text-sm font-semibold text-dm-text-muted no-underline hover:text-dm-text-0"
          >
            Unifilar
          </RouterLink>
          <RouterLink
            to="/layout"
            class="text-sm font-semibold text-dm-text-muted no-underline hover:text-dm-text-0"
          >
            Layout
          </RouterLink>
          <RouterLink
            to="/perfil"
            class="text-sm font-semibold text-dm-text-muted no-underline hover:text-dm-text-0"
          >
            Mi cuenta
          </RouterLink>
        </nav>
        <div class="flex items-center gap-2">
          <!-- Switch de Tema Dual (Claro IRAM / Oscuro SCADA) -->
          <button
            data-test="boton-tema"
            type="button"
            class="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-dm-text-0/15 bg-dm-surface-0/60 text-dm-text-0 transition hover:bg-dm-surface-1 cursor-pointer"
            :aria-label="tema === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
            :title="tema === 'dark' ? 'Modo claro (Industrial Light)' : 'Modo oscuro (Dark SCADA)'"
            @click="alternarTema"
          >
            <!-- Icono Sol para modo oscuro -->
            <svg
              v-if="tema === 'dark'"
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

          <BaseButton data-test="boton-salir" variante="secundario" @click="cerrarSesion">
            Salir
          </BaseButton>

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
          <nav class="flex flex-col gap-2" aria-label="Navegación móvil">
            <RouterLink
              to="/"
              data-test="link-movil-dashboard"
              class="flex items-center rounded-lg px-3 py-2.5 text-base font-semibold text-dm-text-muted no-underline transition-colors hover:bg-dm-surface-1 hover:text-dm-text-0 active:scale-[0.99]"
              @click="cerrarMenuMovil"
            >
              Dashboard
            </RouterLink>
            <RouterLink
              to="/dispositivos"
              data-test="link-movil-dispositivos"
              class="flex items-center rounded-lg px-3 py-2.5 text-base font-semibold text-dm-text-muted no-underline transition-colors hover:bg-dm-surface-1 hover:text-dm-text-0 active:scale-[0.99]"
              @click="cerrarMenuMovil"
            >
              Dispositivos
            </RouterLink>
            <RouterLink
              to="/unifilar"
              data-test="link-movil-unifilar"
              class="flex items-center rounded-lg px-3 py-2.5 text-base font-semibold text-dm-text-muted no-underline transition-colors hover:bg-dm-surface-1 hover:text-dm-text-0 active:scale-[0.99]"
              @click="cerrarMenuMovil"
            >
              Unifilar
            </RouterLink>
            <RouterLink
              to="/layout"
              data-test="link-movil-layout"
              class="flex items-center rounded-lg px-3 py-2.5 text-base font-semibold text-dm-text-muted no-underline transition-colors hover:bg-dm-surface-1 hover:text-dm-text-0 active:scale-[0.99]"
              @click="cerrarMenuMovil"
            >
              Layout
            </RouterLink>
            <RouterLink
              to="/perfil"
              data-test="link-movil-perfil"
              class="flex items-center rounded-lg px-3 py-2.5 text-base font-semibold text-dm-text-muted no-underline transition-colors hover:bg-dm-surface-1 hover:text-dm-text-0 active:scale-[0.99]"
              @click="cerrarMenuMovil"
            >
              Mi cuenta
            </RouterLink>
          </nav>
        </div>
      </Transition>
    </header>
    <main id="contenido-principal" class="flex-1 overflow-y-auto">
      <RouterView />
    </main>
    <footer class="app-footer border-t border-dm-text-0/10 bg-dm-bg-0/95 py-3 sm:py-6">
      <div class="mx-auto max-w-7xl px-4 text-center">
        <p class="text-lg font-extrabold tracking-wide text-dm-text-0">DataMaq</p>
        <p class="mt-1 text-sm text-dm-text-muted">Telemetría industrial en tiempo real</p>
        <p class="mt-2 text-xs text-dm-text-muted opacity-60">© 2026 DataMaq</p>
      </div>
    </footer>
    <VersionBadge />
  </div>
</template>

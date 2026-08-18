<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import { useLogin } from '@/features/auth/composables/useLogin'
import { useAuthStore } from '@/features/auth/stores/authStore'
import { SITIO_URL } from '@/shared/config/constants'
import BaseButton from '@/shared/ui/BaseButton.vue'
import VersionBadge from '@/shared/ui/VersionBadge.vue'

const auth = useAuthStore()
const route = useRoute()
const { cerrarSesion } = useLogin()

const mostrarCabecera = computed(() => {
  if (!auth.estaAutenticado) return false
  return route.name === 'dashboard' || route.name === 'dispositivos' || route.name === 'perfil'
})
</script>

<template>
  <div class="app-shell min-h-screen bg-dm-bg-0 text-dm-text-0">
    <a class="skip-link" href="#contenido-principal">Saltar al contenido principal</a>
    <header
      v-if="mostrarCabecera"
      class="app-header sticky top-0 z-40 border-b border-dm-text-0/10 bg-dm-bg-0/80 backdrop-blur-md"
    >
      <div class="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4">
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
        <nav class="flex items-center gap-4" aria-label="Navegación principal">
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
            to="/perfil"
            class="text-sm font-semibold text-dm-text-muted no-underline hover:text-dm-text-0"
          >
            Mi cuenta
          </RouterLink>
        </nav>
        <BaseButton variante="secundario" @click="cerrarSesion">Salir</BaseButton>
      </div>
    </header>
    <main id="contenido-principal">
      <RouterView />
    </main>
    <footer class="app-footer border-t border-dm-text-0/10 bg-dm-bg-0/95 py-6">
      <div class="mx-auto max-w-7xl px-4 text-center">
        <p class="text-lg font-extrabold tracking-wide text-dm-text-0">DataMaq</p>
        <p class="mt-1 text-sm text-dm-text-muted">Telemetría industrial en tiempo real</p>
        <p class="mt-2 text-xs text-dm-text-muted opacity-60">© 2026 DataMaq</p>
      </div>
    </footer>
    <VersionBadge />
  </div>
</template>

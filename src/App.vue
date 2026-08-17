<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

import { useLogin } from '@/features/auth/composables/useLogin'
import { useAuthStore } from '@/features/auth/stores/authStore'
import BaseButton from '@/shared/ui/BaseButton.vue'

const auth = useAuthStore()
const route = useRoute()
const { cerrarSesion } = useLogin()

const mostrarCabecera = computed(() => auth.estaAutenticado && route.name === 'dashboard')
</script>

<template>
  <div class="min-h-screen bg-slate-50">
    <header
      v-if="mostrarCabecera"
      class="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3"
    >
      <span class="text-lg font-semibold text-slate-900">DataMaq · Telemetría</span>
      <BaseButton variante="secundario" @click="cerrarSesion">Salir</BaseButton>
    </header>
    <RouterView />
  </div>
</template>

<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

import type { EstadoConexion } from '@/core/types/websocket'
import EstadoDatos from '@/features/telemetria/components/EstadoDatos.vue'

defineProps<{
  titulo: string
  estado: EstadoConexion
  /** Marca de tiempo de la última lectura de lo que se está viendo. */
  registradoEn: string | null
  errorDispositivos: string | null
  errorTelemetria: string | null
  /** Con el equipo o la planta sin datos nuevos: a dónde ir para pedir asistencia. */
  asistencia?: RouteLocationRaw | null
}>()

const emit = defineEmits<{
  reconectar: []
  reintentarTelemetria: []
}>()
</script>

<template>
  <div class="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
    <h1 class="mr-auto text-lg font-semibold text-dm-text-0 sm:text-xl">{{ titulo }}</h1>
    <EstadoDatos :estado="estado" :registrado-en="registradoEn" />
    <RouterLink
      v-if="asistencia"
      data-test="asistencia-sin-datos"
      :to="asistencia"
      class="inline-flex min-h-[48px] items-center text-sm font-semibold text-dm-text-0 underline underline-offset-4"
      >Pedir asistencia</RouterLink
    >
    <button
      v-if="estado === 'desconectado'"
      data-test="boton-reconectar"
      type="button"
      class="inline-flex min-h-[48px] cursor-pointer touch-manipulation items-center rounded-lg border border-dm-border px-3 py-1 text-sm font-semibold text-dm-text-0 transition-colors hover:bg-dm-surface-1"
      @click="emit('reconectar')"
    >
      Reconectar
    </button>
  </div>

  <p
    v-if="errorDispositivos"
    role="alert"
    class="mb-4 rounded-xl border border-dm-danger/30 bg-dm-danger/10 px-4 py-3 text-sm text-dm-danger"
  >
    {{ errorDispositivos }}
  </p>

  <!-- Banner de Error en Telemetría con Reintento -->
  <div
    v-if="errorTelemetria"
    data-test="banner-error-telemetria"
    role="alert"
    class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dm-danger/30 bg-dm-danger/10 px-4 py-3 text-sm text-dm-danger"
  >
    <div class="flex items-center gap-2">
      <span>{{ errorTelemetria }}</span>
    </div>
    <button
      data-test="btn-reintentar-telemetria"
      type="button"
      class="inline-flex items-center gap-1.5 rounded-lg border border-dm-danger/40 bg-dm-danger/20 px-3 py-1 min-h-[48px] text-xs font-semibold text-dm-danger transition-all duration-150 ease-out hover:bg-dm-danger/30 active:scale-95 cursor-pointer touch-manipulation"
      @click="emit('reintentarTelemetria')"
    >
      <svg
        class="h-3.5 w-3.5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        stroke-width="2"
        aria-hidden="true"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
        />
      </svg>
      <span>Reintentar carga</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { EstadoConexion } from '@/core/types/websocket'
import { useConexionStore } from '@/features/telemetria/stores/conexion'

const props = withDefaults(
  defineProps<{
    estado?: EstadoConexion | null
    mostrarBotonReconectar?: boolean
  }>(),
  {
    estado: null,
    mostrarBotonReconectar: true,
  },
)

const emit = defineEmits<{
  (e: 'reconectar'): void
}>()

const conexionStore = useConexionStore()

const estadoActual = computed<EstadoConexion>(() => {
  if (props.estado !== null && props.estado !== undefined) {
    return props.estado
  }
  return conexionStore.estadoConexion
})

const esConectado = computed(() => estadoActual.value === 'conectado')
const esConectando = computed(() => estadoActual.value === 'conectando')
const esDesconectado = computed(() => estadoActual.value === 'desconectado')

const etiquetaEstado = computed(() => {
  if (esConectado.value) return 'Conectado'
  if (esConectando.value) return 'Reconectando'
  return 'Fuera de línea'
})

const mensajeEstado = computed(() => {
  if (esConectado.value) return 'Telemetría en tiempo real activa (WebSocket)'
  if (esConectando.value) return 'Restableciendo enlace de telemetría...'
  return 'Enlace caído. Operando con última lectura en caché'
})
</script>

<template>
  <div
    data-test="banner-estado-enlace"
    role="status"
    aria-live="polite"
    class="pointer-events-auto flex flex-wrap items-center justify-between gap-3 rounded-xl border p-2.5 sm:px-4 sm:py-2 transition-colors duration-200"
    :class="{
      'border-dm-success/30 bg-dm-success/10 text-dm-success': esConectado,
      'border-dm-warning/30 bg-dm-warning/10 text-dm-warning': esConectando,
      'border-dm-danger/30 bg-dm-danger/10 text-dm-danger': esDesconectado,
    }"
  >
    <div class="flex items-center gap-2.5">
      <!-- Indicador luminoso no dependiente solo del color -->
      <span
        data-test="indicador-enlace"
        class="relative flex h-3 w-3 shrink-0 items-center justify-center"
      >
        <span
          v-if="esConectado"
          class="absolute inline-flex h-full w-full animate-ping rounded-full bg-dm-success opacity-75"
        />
        <span
          class="relative inline-flex h-2.5 w-2.5 rounded-full"
          :class="{
            'bg-dm-success': esConectado,
            'bg-dm-warning animate-pulse': esConectando,
            'bg-dm-danger': esDesconectado,
          }"
        />
      </span>

      <!-- Texto descriptivo con rol y significado explícito -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:gap-2">
        <span
          data-test="estado-enlace-etiqueta"
          class="text-xs font-bold uppercase tracking-wider text-dm-text-0"
        >
          {{ etiquetaEstado }}
        </span>
        <span data-test="estado-enlace-mensaje" class="text-xs opacity-85 text-dm-text-muted">
          {{ mensajeEstado }}
        </span>
      </div>
    </div>

    <!-- Botón de Reconexión accesible y no intrusivo (touch target industrial >=48px) -->
    <button
      v-if="esDesconectado && mostrarBotonReconectar"
      data-test="boton-reconectar-enlace"
      type="button"
      class="inline-flex min-h-[48px] min-w-[48px] sm:min-h-0 sm:min-w-0 items-center gap-1.5 rounded-lg border border-dm-danger/40 bg-dm-danger/20 px-3 py-1.5 text-xs font-semibold text-dm-danger transition-all duration-150 ease-out hover:bg-dm-danger/30 active:scale-95 cursor-pointer touch-manipulation focus:outline-none focus:ring-2 focus:ring-dm-danger/50"
      aria-label="Reintentar conexión de telemetría en vivo"
      @click="emit('reconectar')"
    >
      <svg
        class="h-4 w-4 shrink-0"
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
      <span>Reconectar</span>
    </button>
  </div>
</template>

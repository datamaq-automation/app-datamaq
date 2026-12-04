<script setup lang="ts">
import { useMenuDesplegable } from '@/shared/composables/useMenuDesplegable'

defineProps<{
  conectado: boolean
  conectando: boolean
  desconectado: boolean
  errorDispositivos: string | null
  errorTelemetria: string | null
}>()

const emit = defineEmits<{
  reconectar: []
  reintentarTelemetria: []
  abrirSgeDocs: []
  abrirNormativas: []
}>()

const {
  abierto: menuDocsAbierto,
  contenedorRef: menuDocsRef,
  alternar: alternarMenuDocs,
  cerrar: cerrarMenuDocs,
} = useMenuDesplegable()

function manejarAbrirSgeDocs(): void {
  emit('abrirSgeDocs')
  cerrarMenuDocs()
}

function manejarAbrirNormativas(): void {
  emit('abrirNormativas')
  cerrarMenuDocs()
}
</script>

<template>
  <!-- Banner de Estado del Enlace No Intrusivo (ISO 9241-210 / 220) -->
  <div
    data-test="banner-estado-enlace-contenedor"
    role="status"
    aria-live="polite"
    class="mb-4 flex flex-wrap items-center gap-3 pointer-events-auto"
  >
    <span
      data-test="estado-conexion"
      class="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium transition-colors"
      :class="{
        'bg-dm-success/15 text-dm-success': conectado,
        'bg-dm-warning/15 text-dm-warning': conectando,
        'bg-dm-danger/15 text-dm-danger': desconectado,
      }"
    >
      <span class="relative flex h-2 w-2">
        <span
          v-if="conectado"
          class="absolute inline-flex h-full w-full animate-ping rounded-full bg-dm-success opacity-75"
        />
        <span
          class="relative inline-flex h-2 w-2 rounded-full"
          :class="{
            'bg-dm-success': conectado,
            'bg-dm-warning animate-pulse': conectando,
            'bg-dm-danger': desconectado,
          }"
        />
      </span>
      {{ conectado ? 'En vivo' : conectando ? 'Conectando...' : 'Desconectado' }}
    </span>

    <!-- Botón de Reconexión Manual cuando está desconectado (touch target industrial >=48px) -->
    <button
      v-if="desconectado"
      data-test="boton-reconectar"
      type="button"
      class="inline-flex min-h-[48px] sm:min-h-0 items-center gap-1.5 rounded-lg border border-dm-primary/30 bg-dm-primary/10 px-2.5 py-1 text-xs font-semibold text-dm-primary transition-all duration-150 ease-out hover:bg-dm-primary/20 active:scale-95 cursor-pointer touch-manipulation"
      @click="emit('reconectar')"
    >
      <svg
        class="h-3.5 w-3.5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        stroke-width="2"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
        />
      </svg>
      <span>Reconectar</span>
    </button>

    <!-- Menú de Documentación (agrupa Guías SGE y Criterios Normativos) -->
    <div ref="menuDocsRef" class="relative ml-auto" @keydown.escape="cerrarMenuDocs">
      <button
        data-test="btn-abrir-menu-docs"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border border-dm-text-0/15 bg-dm-surface-1/60 px-3 py-1 text-xs font-semibold text-dm-text-0 transition-all duration-150 ease-out hover:bg-dm-surface-2 hover:border-dm-text-0/30 active:scale-95 cursor-pointer shadow-sm touch-manipulation"
        :aria-expanded="menuDocsAbierto"
        aria-haspopup="menu"
        @click="alternarMenuDocs"
      >
        <span>📖</span>
        <span>Documentación</span>
      </button>

      <div
        v-if="menuDocsAbierto"
        data-test="menu-docs-panel"
        role="menu"
        class="absolute right-0 z-20 mt-1 w-56 overflow-hidden rounded-xl border border-dm-text-0/10 bg-dm-surface-0 shadow-lg backdrop-blur"
      >
        <button
          data-test="btn-abrir-sge-docs"
          type="button"
          role="menuitem"
          class="flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs font-semibold text-dm-text-0 transition-colors hover:bg-dm-surface-2 cursor-pointer touch-manipulation"
          @click="manejarAbrirSgeDocs"
        >
          <span>📖</span>
          <span>Centro de Guías SGE</span>
        </button>
        <button
          data-test="btn-abrir-normativas"
          type="button"
          role="menuitem"
          class="flex w-full items-center gap-2 px-3 py-2.5 text-left text-xs font-semibold text-dm-text-0 transition-colors hover:bg-dm-surface-2 cursor-pointer touch-manipulation"
          @click="manejarAbrirNormativas"
        >
          <span>📚</span>
          <span>Criterios Normativos</span>
        </button>
      </div>
    </div>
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
      <span aria-hidden="true">⚠️</span>
      <span>{{ errorTelemetria }}</span>
    </div>
    <button
      data-test="btn-reintentar-telemetria"
      type="button"
      class="inline-flex items-center gap-1.5 rounded-lg border border-dm-danger/40 bg-dm-danger/20 px-3 py-1 text-xs font-semibold text-dm-danger transition-all duration-150 ease-out hover:bg-dm-danger/30 active:scale-95 cursor-pointer touch-manipulation"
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

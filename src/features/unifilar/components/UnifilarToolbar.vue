<script setup lang="ts">
import type { ModoVisualizacionUnifilar } from '@/features/unifilar/types/unifilar'
import { useMenuDesplegable } from '@/shared/composables/useMenuDesplegable'

defineProps<{
  modo: ModoVisualizacionUnifilar
}>()

const emit = defineEmits<{
  (e: 'update:modo', modo: ModoVisualizacionUnifilar): void
  (e: 'zoom-in'): void
  (e: 'zoom-out'): void
  (e: 'reset-view'): void
}>()

const {
  abierto: leyendaAbierta,
  contenedorRef: leyendaRef,
  alternar: alternarLeyenda,
  cerrar: cerrarLeyenda,
} = useMenuDesplegable()
</script>

<template>
  <div
    class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dm-text-0/10 bg-dm-surface-0/80 p-3 shadow-md backdrop-blur sm:gap-4"
    data-test="unifilar-toolbar"
  >
    <!-- Selector de Capas / Modo de Visualización -->
    <div
      class="flex max-w-full items-center gap-1.5 overflow-x-auto rounded-lg bg-dm-surface-1/60 p-1"
    >
      <button
        type="button"
        class="inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 min-h-[48px] text-xs font-semibold transition"
        :class="
          modo === 'potencia'
            ? 'bg-dm-primary text-dm-on-primary shadow-sm'
            : 'text-dm-text-muted hover:text-dm-text-0'
        "
        :aria-pressed="modo === 'potencia'"
        data-test="btn-modo-potencia"
        @click="emit('update:modo', 'potencia')"
      >
        <span aria-hidden="true">⚡</span>
        <span>Flujo de Potencia</span>
      </button>

      <button
        type="button"
        class="inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 min-h-[48px] text-xs font-semibold transition"
        :class="
          modo === 'calidad'
            ? 'bg-dm-primary text-dm-on-primary shadow-sm'
            : 'text-dm-text-muted hover:text-dm-text-0'
        "
        :aria-pressed="modo === 'calidad'"
        data-test="btn-modo-calidad"
        @click="emit('update:modo', 'calidad')"
      >
        <span aria-hidden="true">📊</span>
        <span>Calidad & Armónicos</span>
      </button>

      <button
        type="button"
        class="inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 min-h-[48px] text-xs font-semibold transition"
        :class="
          modo === 'esquematico'
            ? 'bg-dm-primary text-dm-on-primary shadow-sm'
            : 'text-dm-text-muted hover:text-dm-text-0'
        "
        :aria-pressed="modo === 'esquematico'"
        data-test="btn-modo-esquematico"
        @click="emit('update:modo', 'esquematico')"
      >
        <span aria-hidden="true">📐</span>
        <span>Esquemático Puro</span>
      </button>

      <button
        type="button"
        class="inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 min-h-[48px] text-xs font-semibold transition"
        :class="
          modo === 'layout'
            ? 'bg-dm-primary text-dm-on-primary shadow-sm'
            : 'text-dm-text-muted hover:text-dm-text-0'
        "
        :aria-pressed="modo === 'layout'"
        data-test="btn-modo-layout"
        @click="emit('update:modo', 'layout')"
      >
        <span aria-hidden="true">🗺️</span>
        <span>Layout Espacial</span>
      </button>
    </div>

    <!-- Leyenda Normalizada IEC (popover) -->
    <div v-if="modo !== 'layout'" ref="leyendaRef" class="relative" @keydown.escape="cerrarLeyenda">
      <button
        type="button"
        title="Norma IEC"
        aria-label="Norma IEC"
        aria-haspopup="dialog"
        :aria-expanded="leyendaAbierta"
        class="inline-flex h-12 w-12 items-center justify-center rounded-lg border border-dm-text-0/10 bg-dm-surface-1/40 text-sm font-bold text-dm-text-0 transition hover:bg-dm-surface-1/80"
        data-test="btn-leyenda-iec"
        @click="alternarLeyenda"
      >
        ⓘ
      </button>

      <div
        v-if="leyendaAbierta"
        data-test="popover-leyenda-iec"
        role="dialog"
        class="absolute left-0 z-20 mt-1 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-dm-text-0/10 bg-dm-surface-0 p-3 shadow-lg backdrop-blur"
      >
        <span class="mb-2 block text-xs font-semibold text-dm-text-0">Norma IEC</span>
        <div class="flex flex-col gap-2 text-xs text-dm-text-muted">
          <span class="inline-flex items-center gap-2">
            <span class="h-2 w-2 rounded-full bg-red-500" />
            <span>Cerrado (En Servicio)</span>
          </span>
          <span class="inline-flex items-center gap-2">
            <span class="h-2 w-2 rounded-full bg-emerald-500" />
            <span>Abierto (Seguro)</span>
          </span>
          <span class="inline-flex items-center gap-2">
            <span class="h-2 w-2 rounded-full bg-dm-warning" />
            <span>Falla / Trip</span>
          </span>
        </div>
      </div>
    </div>

    <!-- Controles de Navegación y Zoom -->
    <div v-if="modo !== 'layout'" class="flex items-center gap-1">
      <button
        type="button"
        title="Acercar (+)"
        aria-label="Acercar"
        class="inline-flex h-12 w-12 items-center justify-center rounded-lg border border-dm-text-0/10 bg-dm-surface-1/40 font-bold text-dm-text-0 transition hover:bg-dm-surface-1/80"
        data-test="btn-zoom-in"
        @click="emit('zoom-in')"
      >
        +
      </button>
      <button
        type="button"
        title="Alejar (-)"
        aria-label="Alejar"
        class="inline-flex h-12 w-12 items-center justify-center rounded-lg border border-dm-text-0/10 bg-dm-surface-1/40 font-bold text-dm-text-0 transition hover:bg-dm-surface-1/80"
        data-test="btn-zoom-out"
        @click="emit('zoom-out')"
      >
        −
      </button>
      <button
        type="button"
        title="Centrar plano"
        class="inline-flex h-12 px-3 items-center justify-center rounded-lg border border-dm-text-0/10 bg-dm-surface-1/40 text-xs font-semibold text-dm-text-0 transition hover:bg-dm-surface-1/80"
        data-test="btn-reset-view"
        @click="emit('reset-view')"
      >
        Centrar
      </button>
    </div>
  </div>
</template>

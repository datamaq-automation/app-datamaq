<script setup lang="ts">
import type { ModoVisualizacionUnifilar } from '@/features/unifilar/types/unifilar'

defineProps<{
  modo: ModoVisualizacionUnifilar
}>()

const emit = defineEmits<{
  (e: 'update:modo', modo: ModoVisualizacionUnifilar): void
  (e: 'zoom-in'): void
  (e: 'zoom-out'): void
  (e: 'reset-view'): void
}>()
</script>

<template>
  <div
    class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dm-text-0/10 bg-dm-surface-0/80 p-3 shadow-md backdrop-blur sm:gap-4"
    data-test="unifilar-toolbar"
  >
    <!-- Selector de Capas / Modo de Visualización -->
    <div class="flex items-center gap-1.5 rounded-lg bg-dm-surface-1/60 p-1">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition"
        :class="
          modo === 'potencia'
            ? 'bg-dm-primary text-white shadow-sm'
            : 'text-dm-text-muted hover:text-dm-text-0'
        "
        data-test="btn-modo-potencia"
        @click="emit('update:modo', 'potencia')"
      >
        <span>⚡</span>
        <span>Flujo de Potencia</span>
      </button>

      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition"
        :class="
          modo === 'calidad'
            ? 'bg-dm-primary text-white shadow-sm'
            : 'text-dm-text-muted hover:text-dm-text-0'
        "
        data-test="btn-modo-calidad"
        @click="emit('update:modo', 'calidad')"
      >
        <span>📊</span>
        <span>Calidad & Armónicos</span>
      </button>

      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition"
        :class="
          modo === 'esquematico'
            ? 'bg-dm-primary text-white shadow-sm'
            : 'text-dm-text-muted hover:text-dm-text-0'
        "
        data-test="btn-modo-esquematico"
        @click="emit('update:modo', 'esquematico')"
      >
        <span>📐</span>
        <span>Esquemático Puro</span>
      </button>
    </div>

    <!-- Leyenda Normalizada IEC -->
    <div class="hidden items-center gap-3 text-xs text-dm-text-muted lg:flex">
      <span class="font-medium text-dm-text-0">Norma IEC:</span>
      <span class="inline-flex items-center gap-1">
        <span class="h-2 w-2 rounded-full bg-red-500" />
        <span>Cerrado (En Servicio)</span>
      </span>
      <span class="inline-flex items-center gap-1">
        <span class="h-2 w-2 rounded-full bg-emerald-500" />
        <span>Abierto (Seguro)</span>
      </span>
      <span class="inline-flex items-center gap-1">
        <span class="h-2 w-2 rounded-full bg-amber-500" />
        <span>Falla / Trip</span>
      </span>
    </div>

    <!-- Controles de Navegación y Zoom -->
    <div class="flex items-center gap-1">
      <button
        type="button"
        title="Acercar (+)"
        class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-dm-text-0/10 bg-dm-surface-1/40 font-bold text-dm-text-0 transition hover:bg-dm-surface-1/80"
        data-test="btn-zoom-in"
        @click="emit('zoom-in')"
      >
        +
      </button>
      <button
        type="button"
        title="Alejar (-)"
        class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-dm-text-0/10 bg-dm-surface-1/40 font-bold text-dm-text-0 transition hover:bg-dm-surface-1/80"
        data-test="btn-zoom-out"
        @click="emit('zoom-out')"
      >
        −
      </button>
      <button
        type="button"
        title="Centrar plano"
        class="inline-flex h-8 px-2.5 items-center justify-center rounded-lg border border-dm-text-0/10 bg-dm-surface-1/40 text-xs font-semibold text-dm-text-0 transition hover:bg-dm-surface-1/80"
        data-test="btn-reset-view"
        @click="emit('reset-view')"
      >
        Centrar
      </button>
    </div>
  </div>
</template>

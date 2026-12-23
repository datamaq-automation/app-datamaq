<script setup lang="ts">
import NavegacionVentanaTemporal from '@/features/telemetria/components/NavegacionVentanaTemporal.vue'
import type { DireccionDesplazamiento } from '@/features/telemetria/dominio/navegacionTemporal'

withDefaults(
  defineProps<{
    hasta: Date | null
    rangoActivo: number
    datosDesde: Date | null
    tieneDatos: boolean
    cargando?: boolean
    enVivoReal?: boolean
  }>(),
  { enVivoReal: true },
)

const emit = defineEmits<{
  (e: 'desplazarVentana', direccion: DireccionDesplazamiento): void
  (e: 'volverAhora'): void
  (e: 'exportarCsv'): void
  (e: 'seleccionarRango', horas: number): void
}>()
</script>

<template>
  <div
    class="flex flex-wrap items-center justify-between gap-2 border-t border-dm-text-0/5 pt-2.5 px-1 text-xs"
  >
    <div class="flex flex-wrap items-center gap-2">
      <NavegacionVentanaTemporal
        :hasta="hasta"
        :rango-horas="rangoActivo"
        :datos-desde="datosDesde"
        :en-vivo-real="enVivoReal"
        @desplazar="(direccion) => emit('desplazarVentana', direccion)"
        @volver-ahora="emit('volverAhora')"
      />

      <button
        type="button"
        data-test="btn-exportar-csv"
        :disabled="!tieneDatos || cargando"
        aria-label="Exportar telemetría a archivo CSV"
        title="Exportar datos visibles a CSV"
        class="inline-flex items-center gap-1.5 rounded-lg border border-dm-text-0/10 bg-dm-surface-1/60 px-3 py-2 min-h-[48px] min-w-[48px] text-xs font-semibold text-dm-text-muted transition-all duration-150 ease-out active:scale-95 touch-manipulation disabled:opacity-40 disabled:cursor-not-allowed hover:text-dm-text-0 hover:border-dm-text-0/20"
        @click="emit('exportarCsv')"
      >
        <svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path
            fill-rule="evenodd"
            d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm3.293-7.707a1 1 0 011.414 0L9 10.586V3a1 1 0 112 0v7.586l1.293-1.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-3-3a1 1 0 010-1.414z"
            clip-rule="evenodd"
          />
        </svg>
        <span class="hidden sm:inline">Exportar CSV</span>
        <span class="sm:hidden">CSV</span>
      </button>
    </div>
    <div
      role="group"
      aria-label="Ancho de la ventana temporal"
      class="inline-flex items-center rounded-lg border border-dm-text-0/10 bg-dm-surface-1/60 p-0.5"
    >
      <button
        data-test="rango-1h"
        type="button"
        class="rounded-md px-3 py-2 min-h-[48px] min-w-[48px] text-xs font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation flex items-center justify-center"
        :class="
          rangoActivo === 1
            ? 'bg-dm-primary/20 text-dm-primary font-bold shadow-sm'
            : 'text-dm-text-muted hover:text-dm-text-0'
        "
        @click="emit('seleccionarRango', 1)"
      >
        <span class="sm:hidden">1h</span>
        <span class="hidden sm:inline">1 hora</span>
      </button>

      <button
        data-test="rango-8h"
        type="button"
        class="rounded-md px-3 py-2 min-h-[48px] min-w-[48px] text-xs font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation flex items-center justify-center"
        :class="
          rangoActivo === 8
            ? 'bg-dm-primary/20 text-dm-primary font-bold shadow-sm'
            : 'text-dm-text-muted hover:text-dm-text-0'
        "
        @click="emit('seleccionarRango', 8)"
      >
        <span class="sm:hidden">8h</span>
        <span class="hidden sm:inline">8 horas</span>
      </button>

      <button
        data-test="rango-24h"
        type="button"
        class="rounded-md px-3 py-2 min-h-[48px] min-w-[48px] text-xs font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation flex items-center justify-center"
        :class="
          rangoActivo === 24
            ? 'bg-dm-primary/20 text-dm-primary font-bold shadow-sm'
            : 'text-dm-text-muted hover:text-dm-text-0'
        "
        @click="emit('seleccionarRango', 24)"
      >
        <span class="sm:hidden">24h</span>
        <span class="hidden sm:inline">24 horas</span>
      </button>

      <button
        data-test="rango-7d"
        type="button"
        class="rounded-md px-3 py-2 min-h-[48px] min-w-[48px] text-xs font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation flex items-center justify-center"
        :class="
          rangoActivo === 168
            ? 'bg-dm-primary/20 text-dm-primary font-bold shadow-sm'
            : 'text-dm-text-muted hover:text-dm-text-0'
        "
        @click="emit('seleccionarRango', 168)"
      >
        <span class="sm:hidden">7d</span>
        <span class="hidden sm:inline">Semana</span>
      </button>
    </div>
  </div>
</template>

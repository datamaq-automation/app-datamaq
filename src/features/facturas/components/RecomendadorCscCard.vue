<script setup lang="ts">
import { formatearMonedaARS } from '@/shared/utils/format'

export interface RecomendacionCsc {
  cscActualKw: number
  cscOptimaKw: number
  ahorroAnualArs: number
  mesesAnalizados?: number
  distribuidora?: string
  tarifa?: string
}

withDefaults(
  defineProps<{
    recomendacion?: RecomendacionCsc | null
    cargando?: boolean
  }>(),
  {
    recomendacion: null,
    cargando: false,
  },
)
</script>

<template>
  <div
    class="flex flex-col gap-3 rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 shadow-sm sm:p-5"
  >
    <div class="flex items-center justify-between gap-2 border-b border-dm-text-0/5 pb-2.5">
      <div class="flex items-center gap-2">
        <span class="text-lg" aria-hidden="true">⚡</span>
        <h2 class="text-sm font-bold text-dm-text-0 sm:text-base">
          Recomendador de Capacidad Convenida (CSC)
        </h2>
      </div>
      <span
        v-if="recomendacion?.distribuidora"
        class="rounded-md bg-dm-surface-1/60 px-2 py-0.5 text-xs font-semibold text-dm-text-muted uppercase"
      >
        {{ recomendacion.distribuidora }}
      </span>
    </div>

    <!-- Estado de carga -->
    <div
      v-if="cargando"
      data-test="recomendador-loading"
      class="py-6 text-center text-sm text-dm-text-muted animate-pulse"
    >
      Analizando historial de demanda y liquidaciones...
    </div>

    <!-- Estado vacío / Sin recomendación calculada -->
    <div
      v-else-if="!recomendacion"
      data-test="recomendador-empty"
      class="py-6 text-center text-sm text-dm-text-muted"
    >
      Se requiere un historial mínimo de liquidaciones oficiales para calcular la capacidad
      convenida que conviene contratar.
    </div>

    <!-- Contenido con recomendación -->
    <div v-else class="flex flex-col gap-4">
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <!-- CSC Actual -->
        <div
          class="flex flex-col justify-between rounded-xl border border-dm-text-0/5 bg-dm-surface-1/50 p-3"
        >
          <span class="text-xs font-medium text-dm-text-muted">CSC Actual</span>
          <div class="mt-1 flex items-baseline gap-1">
            <span data-test="csc-actual" class="text-xl font-extrabold text-dm-text-0">
              {{ recomendacion.cscActualKw.toFixed(1) }}
            </span>
            <span class="text-xs text-dm-text-muted">kW</span>
          </div>
        </div>

        <!-- CSC Óptima -->
        <div
          class="flex flex-col justify-between rounded-xl border border-dm-primary/30 bg-dm-primary/10 p-3"
        >
          <span class="text-xs font-medium text-dm-primary">CSC Óptima Sugerida</span>
          <div class="mt-1 flex items-baseline gap-1">
            <span data-test="csc-optima" class="text-xl font-extrabold text-dm-primary">
              {{ recomendacion.cscOptimaKw.toFixed(1) }}
            </span>
            <span class="text-xs text-dm-primary">kW</span>
          </div>
        </div>

        <!-- Ahorro Anual Proyectado -->
        <div
          class="flex flex-col justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3"
        >
          <span class="text-xs font-medium text-dm-success">Ahorro Anual Proyectado</span>
          <div class="mt-1 flex items-baseline gap-1">
            <span
              data-test="ahorro-anual-proyectado"
              class="text-xl font-extrabold text-dm-success"
            >
              {{ formatearMonedaARS(recomendacion.ahorroAnualArs) }}
            </span>
          </div>
        </div>
      </div>

      <!-- Descargo Legal Obligatorio al pie -->
      <p
        data-test="descargo-legal-recomendador"
        class="mt-1 border-t border-dm-text-0/10 pt-2.5 text-xs italic leading-relaxed text-dm-text-muted"
      >
        Escenario Técnico Sugerido (Informativo). Simulación determinista basada en el historial
        registrado. No constituye asesoramiento legal vinculante ni orden de modificación
        contractual ante la distribuidora.
      </p>
    </div>
  </div>
</template>

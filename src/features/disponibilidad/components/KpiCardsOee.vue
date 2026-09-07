<script setup lang="ts">
import type { MetricasOEEResponse } from '@/core/types/disponibilidad'

defineProps<{
  metricas: MetricasOEEResponse
}>()

function formatearHoras(segundos: number): string {
  const h = segundos / 3600
  return `${h.toFixed(1)} h`
}
</script>

<template>
  <div data-test="kpi-cards-oee" class="grid grid-cols-2 gap-3 sm:grid-cols-4">
    <!-- MTBF -->
    <div class="flex flex-col rounded-xl border border-dm-text-0/10 bg-dm-surface-0/60 p-3.5">
      <div class="flex items-center justify-between text-xs text-dm-text-muted">
        <span>MTBF</span>
        <span class="text-[10px] font-mono text-dm-success">Confiabilidad</span>
      </div>
      <div data-test="kpi-mtbf" class="mt-1 text-lg sm:text-xl font-bold text-dm-text-0">
        {{ metricas.mtbf_horas !== null ? `${metricas.mtbf_horas.toFixed(1)} h` : '—' }}
      </div>
      <span class="text-[11px] text-dm-text-muted">Tiempo medio entre fallas</span>
    </div>

    <!-- MTTR -->
    <div class="flex flex-col rounded-xl border border-dm-text-0/10 bg-dm-surface-0/60 p-3.5">
      <div class="flex items-center justify-between text-xs text-dm-text-muted">
        <span>MTTR</span>
        <span class="text-[10px] font-mono text-dm-warning">Mantenibilidad</span>
      </div>
      <div data-test="kpi-mttr" class="mt-1 text-lg sm:text-xl font-bold text-dm-text-0">
        {{ metricas.mttr_horas !== null ? `${metricas.mttr_horas.toFixed(1)} h` : '—' }}
      </div>
      <span class="text-[11px] text-dm-text-muted">Tiempo medio de reparación</span>
    </div>

    <!-- Paradas No Programadas -->
    <div class="flex flex-col rounded-xl border border-dm-text-0/10 bg-dm-surface-0/60 p-3.5">
      <div class="flex items-center justify-between text-xs text-dm-text-muted">
        <span>Averías</span>
        <span
          class="text-[10px] font-mono"
          :class="
            metricas.cantidad_paradas_no_programadas > 0 ? 'text-dm-danger' : 'text-dm-success'
          "
        >
          {{ metricas.cantidad_paradas_no_programadas }} paradas
        </span>
      </div>
      <div data-test="kpi-paradas-no-prog" class="mt-1 text-lg sm:text-xl font-bold text-dm-text-0">
        {{ formatearHoras(metricas.tiempo_parada_no_programada_segundos) }}
      </div>
      <span class="text-[11px] text-dm-text-muted">Tiempo de parada no programada</span>
    </div>

    <!-- Tiempo de Marcha -->
    <div class="flex flex-col rounded-xl border border-dm-text-0/10 bg-dm-surface-0/60 p-3.5">
      <div class="flex items-center justify-between text-xs text-dm-text-muted">
        <span>Marcha</span>
        <span class="text-[10px] font-mono text-dm-primary">
          {{ metricas.cantidad_ciclos_marcha }} ciclos
        </span>
      </div>
      <div data-test="kpi-marcha" class="mt-1 text-lg sm:text-xl font-bold text-dm-text-0">
        {{ formatearHoras(metricas.tiempo_marcha_segundos) }}
      </div>
      <span class="text-[11px] text-dm-text-muted">Producción efectiva</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { MetricasOEEResponse } from '@/core/types/disponibilidad'

const props = defineProps<{
  metricas: MetricasOEEResponse
}>()

const tiempoTotal = computed(() => Math.max(1, props.metricas.tiempo_total_segundos))

const pctMarcha = computed(() => {
  return ((props.metricas.tiempo_marcha_segundos / tiempoTotal.value) * 100).toFixed(1)
})

const pctParadaProg = computed(() => {
  return ((props.metricas.tiempo_parada_programada_segundos / tiempoTotal.value) * 100).toFixed(1)
})

const pctParadaNoProg = computed(() => {
  return ((props.metricas.tiempo_parada_no_programada_segundos / tiempoTotal.value) * 100).toFixed(
    1,
  )
})

function formatearHoras(segundos: number): string {
  return `${(segundos / 3600).toFixed(1)} h`
}
</script>

<template>
  <div
    data-test="desglose-tiempos-bar"
    class="flex flex-col gap-2 rounded-xl border border-dm-text-0/10 bg-dm-surface-0/60 p-4"
  >
    <div class="flex items-center justify-between text-xs font-semibold text-dm-text-0">
      <span>Distribución Temporal de Máquina</span>
      <span class="text-dm-text-muted"
        >Total: {{ formatearHoras(metricas.tiempo_total_segundos) }}</span
      >
    </div>

    <!-- Barra Proporcional Apilada -->
    <div class="flex h-4 w-full overflow-hidden rounded-full bg-neutral-800">
      <div
        data-test="barra-marcha"
        :style="{ width: `${pctMarcha}%` }"
        class="bg-dm-success transition-all duration-500"
        :title="`Marcha: ${pctMarcha}% (${formatearHoras(metricas.tiempo_marcha_segundos)})`"
      />
      <div
        data-test="barra-parada-prog"
        :style="{ width: `${pctParadaProg}%` }"
        class="bg-sky-500 transition-all duration-500"
        :title="`Parada Programada: ${pctParadaProg}% (${formatearHoras(metricas.tiempo_parada_programada_segundos)})`"
      />
      <div
        data-test="barra-parada-no-prog"
        :style="{ width: `${pctParadaNoProg}%` }"
        class="bg-dm-danger transition-all duration-500"
        :title="`Parada No Programada: ${pctParadaNoProg}% (${formatearHoras(metricas.tiempo_parada_no_programada_segundos)})`"
      />
    </div>

    <!-- Leyenda con Valores -->
    <div class="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-dm-text-muted">
      <div class="flex items-center gap-1.5">
        <span class="h-2.5 w-2.5 rounded-full bg-dm-success" />
        <span
          >Marcha: <strong class="text-dm-text-0">{{ pctMarcha }}%</strong> ({{
            formatearHoras(metricas.tiempo_marcha_segundos)
          }})</span
        >
      </div>
      <div class="flex items-center gap-1.5">
        <span class="h-2.5 w-2.5 rounded-full bg-sky-500" />
        <span
          >Programada: <strong class="text-dm-text-0">{{ pctParadaProg }}%</strong> ({{
            formatearHoras(metricas.tiempo_parada_programada_segundos)
          }})</span
        >
      </div>
      <div class="flex items-center gap-1.5">
        <span class="h-2.5 w-2.5 rounded-full bg-dm-danger" />
        <span
          >Averías/No prog: <strong class="text-dm-text-0">{{ pctParadaNoProg }}%</strong> ({{
            formatearHoras(metricas.tiempo_parada_no_programada_segundos)
          }})</span
        >
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export interface PuntoCusumItem {
  fecha: string
  energiaRealKwh: number
  energiaEsperadaKwh: number
  ahorroKwh: number
  cusumAcumuladoKwh: number
}

const props = withDefaults(
  defineProps<{
    lineaBaseNombre: string
    ahorroTotalKwh: number
    ahorroPorcentual: number
    esMejora: boolean
    detalle: string
    puntosCusum?: PuntoCusumItem[]
  }>(),
  {
    puntosCusum: () => [],
  },
)

const porcentajeFormateado = computed(() => (props.ahorroPorcentual * 100).toFixed(1))
</script>

<template>
  <div
    data-test="card-cusum-chart"
    class="rounded-xl border border-dm-border bg-dm-surface p-4 shadow-sm transition-all hover:border-dm-border-hover"
  >
    <!-- Cabecera -->
    <div class="flex items-start justify-between gap-3">
      <div>
        <h4 class="text-sm font-bold text-dm-text-0">Control CUSUM de Ahorros</h4>
        <p class="text-xs text-dm-text-2">Frente a EnB: {{ lineaBaseNombre }} (ISO 50006)</p>
      </div>
      <div>
        <span
          v-if="esMejora"
          data-test="badge-mejora"
          class="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-400"
        >
          Mejora Continua SGE
        </span>
        <span
          v-else
          data-test="badge-sobreconsumo"
          class="rounded-md border border-rose-500/20 bg-rose-500/10 px-2.5 py-0.5 text-xs font-semibold text-rose-400"
        >
          Desvío Energético
        </span>
      </div>
    </div>

    <!-- Cifras de Ahorro -->
    <div class="mt-4 flex items-baseline gap-2">
      <span
        data-test="ahorro-kwh"
        :class="[esMejora ? 'text-emerald-400' : 'text-rose-400', 'text-2xl font-black']"
      >
        {{ ahorroTotalKwh > 0 ? `+${ahorroTotalKwh.toFixed(1)}` : ahorroTotalKwh.toFixed(1) }}
      </span>
      <span class="text-xs text-dm-text-2">kWh ahorrados</span>
      <span
        data-test="ahorro-pct"
        :class="[esMejora ? 'text-emerald-400' : 'text-rose-400', 'text-xs font-bold']"
      >
        ({{ porcentajeFormateado }}%)
      </span>
    </div>

    <!-- Lista / Puntos de la serie CUSUM -->
    <div
      v-if="puntosCusum.length > 0"
      data-test="puntos-cusum-list"
      class="mt-4 space-y-1.5 border-t border-dm-border pt-3"
    >
      <div
        v-for="(p, idx) in puntosCusum"
        :key="idx"
        data-test="fila-punto-cusum"
        class="flex items-center justify-between text-xs text-dm-text-1"
      >
        <span>{{ p.fecha }}</span>
        <span class="font-mono">Real: {{ p.energiaRealKwh }} kWh</span>
        <span
          class="font-mono font-semibold"
          :class="p.cusumAcumuladoKwh >= 0 ? 'text-emerald-400' : 'text-rose-400'"
        >
          CUSUM: {{ p.cusumAcumuladoKwh.toFixed(1) }} kWh
        </span>
      </div>
    </div>

    <!-- Detalle auditivo -->
    <p data-test="detalle-cusum" class="mt-3 text-xs text-dm-text-2">
      {{ detalle }}
    </p>
  </div>
</template>

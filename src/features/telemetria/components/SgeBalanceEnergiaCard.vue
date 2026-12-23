<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    nodoPadreNombre: string
    energiaPadreKwh: number
    energiaHijosSumadaKwh: number
    residualKwh: number
    residualPorcentual: number
    estado: string
    esAuditableIso50001: boolean
    detalle: string
    thdIPromedioPct?: number | null
  }>(),
  {
    thdIPromedioPct: null,
  },
)

const estadoClase = computed(() => {
  switch (props.estado) {
    case 'CONCILIADO_NORMAL':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400'
    case 'PERDIDAS_ELEVADAS_POR_ARMONICOS':
      return 'border-purple-500/30 bg-purple-500/10 text-purple-400'
    case 'PERDIDAS_ELEVADAS':
      return 'border-dm-warning/30 bg-dm-warning/10 text-dm-warning'
    default:
      return 'border-rose-500/30 bg-rose-500/10 text-rose-400'
  }
})

const estadoEtiqueta = computed(() => {
  switch (props.estado) {
    case 'CONCILIADO_NORMAL':
      return 'Balance Conciliado'
    case 'PERDIDAS_ELEVADAS_POR_ARMONICOS':
      return 'Pérdidas por Armónicos (IEEE 519)'
    case 'PERDIDAS_ELEVADAS':
      return 'Pérdidas Elevadas'
    case 'SOBRECONTEO':
      return 'Sobreconteo en Subcircuitos'
    default:
      return 'Desbalance Crítico'
  }
})

const porcentajeFormateado = computed(() => (props.residualPorcentual * 100).toFixed(1))
</script>

<template>
  <div
    data-test="card-balance-energia"
    class="rounded-xl border border-dm-border bg-dm-surface p-4 shadow-sm transition-all hover:border-dm-border-hover"
  >
    <!-- Cabecera -->
    <div class="flex items-start justify-between gap-3">
      <div>
        <h4 class="text-sm font-bold text-dm-text-0">{{ nodoPadreNombre }}</h4>
        <p class="text-xs text-dm-text-2">
          Balance de Energía & Pérdidas Técnicas (ISO 50001 §6.3)
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <span
          v-if="esAuditableIso50001"
          data-test="badge-auditable"
          class="rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold text-emerald-400"
        >
          Auditable ISO 50001
        </span>
        <span
          data-test="badge-estado"
          :class="[estadoClase, 'rounded-md border px-2 py-0.5 text-[11px] font-semibold']"
        >
          {{ estadoEtiqueta }}
        </span>
      </div>
    </div>

    <!-- Cifras Principales -->
    <div class="mt-4 grid grid-cols-3 gap-2 border-y border-dm-border py-3 text-center">
      <div>
        <span class="text-[11px] text-dm-text-2">Cabecera TGBT</span>
        <p data-test="energia-padre" class="text-sm font-bold text-dm-text-0">
          {{ energiaPadreKwh.toFixed(1) }} <span class="text-xs font-normal">kWh</span>
        </p>
      </div>
      <div>
        <span class="text-[11px] text-dm-text-2">Subcircuitos</span>
        <p data-test="energia-hijos" class="text-sm font-bold text-dm-text-0">
          {{ energiaHijosSumadaKwh.toFixed(1) }} <span class="text-xs font-normal">kWh</span>
        </p>
      </div>
      <div>
        <span class="text-[11px] text-dm-text-2">Pérdidas Técnicas</span>
        <p data-test="residual-kwh" class="text-sm font-bold text-dm-text-0">
          {{ residualKwh.toFixed(1) }}
          <span class="text-xs font-normal">({{ porcentajeFormateado }}%)</span>
        </p>
      </div>
    </div>

    <!-- Indicador THD si aplica -->
    <div
      v-if="thdIPromedioPct !== null"
      data-test="info-thd"
      class="mt-3 flex items-center justify-between rounded-lg bg-purple-500/10 px-3 py-1.5 text-xs text-purple-300"
    >
      <span>Distorsión Armónica en Corriente (THD_I):</span>
      <span class="font-bold">{{ thdIPromedioPct.toFixed(1) }}%</span>
    </div>

    <!-- Detalle / Dictamen del SGE -->
    <p data-test="detalle-balance" class="mt-3 text-xs text-dm-text-1">
      {{ detalle }}
    </p>
  </div>
</template>

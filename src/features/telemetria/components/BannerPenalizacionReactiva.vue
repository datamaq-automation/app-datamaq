<script setup lang="ts">
import type { AnaliticaCalidadEnergia } from '@/core/types/telemetria'
import { formatearMonedaARS } from '@/shared/utils/format'

defineProps<{
  analitica: AnaliticaCalidadEnergia
}>()
</script>

<template>
  <!-- Banner de Auditoría Financiera / Penalización por Reactiva del Backend -->
  <div
    data-test="banner-penalizacion-reactiva"
    class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 sm:p-4 text-xs sm:text-sm text-amber-300"
  >
    <div class="flex items-center gap-2.5">
      <span class="text-base sm:text-lg">💰</span>
      <div>
        <span class="font-bold text-amber-200">Alerta de Penalización por Energía Reactiva:</span>
        <span class="ml-1 text-amber-100">
          Penalización estimada en factura mensual de
          <strong class="font-mono text-amber-200">
            {{ formatearMonedaARS(analitica.penalizacion_estimada_ars) }}
          </strong>
          / mes.
        </span>
        <span
          v-if="analitica.banco_sugerido_kvar !== null"
          class="block sm:inline sm:ml-1 text-[11px] text-amber-300/80"
        >
          (Banco de capacitores sugerido: {{ analitica.banco_sugerido_kvar.toFixed(2) }} kVAr).
        </span>
      </div>
    </div>
  </div>
</template>

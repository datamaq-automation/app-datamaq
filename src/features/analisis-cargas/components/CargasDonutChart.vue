<script setup lang="ts">
import { computed } from 'vue'

import type { ItemAtribucion } from '@/core/types/cargas'

const props = defineProps<{
  items: ItemAtribucion[]
  residualKwh: number | null
  residualPorcentaje: number | null
  totalKwh: number | null
}>()

const PALETA = [
  '#3b82f6', // azul
  '#10b981', // verde esmeralda
  'var(--color-dm-warning)', // ámbar
  '#8b5cf6', // violeta
  '#ec4899', // rosa
  '#06b6d4', // cian
  '#84cc16', // lima
  '#f97316', // naranja
  '#a855f7', // púrpura
]
const COLOR_RESIDUAL = '#64748b' // slate neutro

const RADIO = 60
const CIRCUNFERENCIA = 2 * Math.PI * RADIO // ~376.99

interface SegmentoGrafico {
  id: string
  nombre: string
  kwh: number
  porcentaje: number
  color: string
  dasharray: string
  dashoffset: number
}

const hayDatos = computed(() => {
  if (props.totalKwh === null && props.items.length === 0) return false
  const total = props.totalKwh ?? 0
  return total > 0 || props.items.length > 0
})

// El backend informa lo no atribuido dos veces: como residual y como ítem sin `carga_id`. Con
// residual, el ítem se omite para que el gráfico no pase del 100 %.
const hayResidual = computed(() => props.residualKwh !== null && props.residualKwh > 0)
const itemsVisibles = computed(() =>
  hayResidual.value ? props.items.filter((item) => item.carga_id !== null) : props.items,
)

const segmentos = computed<SegmentoGrafico[]>(() => {
  if (!hayDatos.value) return []

  const resultado: SegmentoGrafico[] = []
  let acumuladoPorcentaje = 0

  // Segmentos de cargas identificadas
  itemsVisibles.value.forEach((item, index) => {
    const pct = Math.max(0, item.porcentaje)
    const longitud = (pct / 100) * CIRCUNFERENCIA
    const offset = (acumuladoPorcentaje / 100) * CIRCUNFERENCIA

    resultado.push({
      id: item.carga_id ?? `item-${index}`,
      nombre: item.nombre,
      kwh: item.energia_kwh,
      porcentaje: pct,
      color: item.carga_id === null ? COLOR_RESIDUAL : (PALETA[index % PALETA.length] ?? '#3b82f6'),
      dasharray: `${longitud.toFixed(2)} ${CIRCUNFERENCIA.toFixed(2)}`,
      dashoffset: -offset,
    })

    acumuladoPorcentaje += pct
  })

  // Segmento residual honesto
  if (props.residualKwh !== null && props.residualKwh > 0) {
    const residualPct = Math.max(0, props.residualPorcentaje ?? 0)
    const longitud = (residualPct / 100) * CIRCUNFERENCIA
    const offset = (acumuladoPorcentaje / 100) * CIRCUNFERENCIA

    resultado.push({
      id: 'residual',
      nombre: 'Residual (No atribuido)',
      kwh: props.residualKwh,
      porcentaje: residualPct,
      color: COLOR_RESIDUAL,
      dasharray: `${longitud.toFixed(2)} ${CIRCUNFERENCIA.toFixed(2)}`,
      dashoffset: -offset,
    })
  }

  return resultado
})

const totalFormateado = computed(() => {
  if (props.totalKwh === null) return '0.0'
  return props.totalKwh.toFixed(1)
})
</script>

<template>
  <div class="cargas-donut-chart flex flex-col items-center gap-6">
    <div v-if="!hayDatos" class="py-12 text-center text-sm text-dm-text-muted">
      Sin datos de atribución para el período seleccionado.
    </div>

    <div v-else class="flex flex-col md:flex-row items-center justify-around w-full gap-6">
      <!-- SVG Donut -->
      <div class="relative flex items-center justify-center">
        <svg
          viewBox="0 0 160 160"
          class="w-48 h-48 -rotate-90 transform"
          role="img"
          aria-label="Gráfico de distribución energética por cargas"
        >
          <!-- Círculo de fondo base -->
          <circle
            cx="80"
            cy="80"
            :r="RADIO"
            fill="transparent"
            stroke="currentColor"
            stroke-width="18"
            class="text-dm-text-0/5"
          />
          <!-- Segmentos individuales -->
          <circle
            v-for="seg in segmentos"
            :key="seg.id"
            cx="80"
            cy="80"
            :r="RADIO"
            fill="transparent"
            :stroke="seg.color"
            stroke-width="18"
            :stroke-dasharray="seg.dasharray"
            :stroke-dashoffset="seg.dashoffset"
            class="transition-all duration-300 hover:opacity-80"
          />
        </svg>

        <!-- KPI Central -->
        <div class="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span class="text-xs font-semibold uppercase tracking-wider text-dm-text-muted"
            >Total</span
          >
          <span class="text-xl font-bold text-dm-text-0">{{ totalFormateado }}</span>
          <span class="text-xs text-dm-text-muted">kWh</span>
        </div>
      </div>

      <!-- Leyenda interactiva -->
      <div class="w-full max-w-sm space-y-2" role="group" aria-label="Detalle de cargas y residual">
        <div
          v-for="seg in segmentos"
          :key="seg.id"
          class="flex items-center justify-between rounded-lg p-2 transition-colors hover:bg-dm-surface-1/50 text-sm"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <span
              class="h-3 w-3 shrink-0 rounded-full"
              :style="{ backgroundColor: seg.color }"
              aria-hidden="true"
            />
            <span class="min-w-0 break-words font-medium text-dm-text-0">{{ seg.nombre }}</span>
          </div>
          <div class="flex items-center gap-3 shrink-0 text-right">
            <span class="font-mono text-dm-text-muted">{{ seg.kwh.toFixed(1) }} kWh</span>
            <span class="w-14 font-mono font-semibold text-dm-text-0"
              >{{ seg.porcentaje.toFixed(1) }}%</span
            >
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

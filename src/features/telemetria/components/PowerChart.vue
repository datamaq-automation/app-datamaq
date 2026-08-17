<script setup lang="ts">
import { computed } from 'vue'

import type { LecturaInstantanea } from '@/core/types/telemetria'

const props = defineProps<{
  lecturas: LecturaInstantanea[]
}>()

const ANCHO = 600
const ALTO = 220
const PADDING = 12

const puntos = computed(() => {
  const valores = props.lecturas.map((l) => l.potencia_activa_total_W ?? 0)
  if (valores.length === 0) return ''
  const max = Math.max(...valores, 1)
  return valores
    .map((v, i) => {
      const x = PADDING + (i / Math.max(valores.length - 1, 1)) * (ANCHO - 2 * PADDING)
      const y = ALTO - PADDING - (v / max) * (ALTO - 2 * PADDING)
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
})

const tieneDatos = computed(() => props.lecturas.length > 0)
</script>

<template>
  <svg
    :viewBox="`0 0 ${ANCHO} ${ALTO}`"
    class="h-full w-full"
    role="img"
    aria-label="Gráfico de potencia activa"
  >
    <polyline
      v-if="tieneDatos"
      :points="puntos"
      fill="none"
      stroke-width="2"
      class="stroke-dm-primary"
    />
    <text
      v-if="!tieneDatos"
      :x="ANCHO / 2"
      :y="ALTO / 2"
      text-anchor="middle"
      class="fill-dm-text-muted text-xs"
    >
      Sin datos
    </text>
  </svg>
</template>

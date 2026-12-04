<script setup lang="ts">
import { formatearPotencia } from '@/shared/utils/format'

defineProps<{
  xInicio: number
  xFin: number
  umbralFueraPuntaW: number | null | undefined
  umbralFueraPuntaVisible: boolean
  posicionYFueraPunta: number | null
  umbralPuntaW: number | null | undefined
  umbralPuntaVisible: boolean
  posicionYPunta: number | null
}>()
</script>

<template>
  <g data-test="grupo-umbrales-contratados">
    <!-- Umbral Fuera de Punta -->
    <g
      v-if="umbralFueraPuntaVisible && posicionYFueraPunta !== null"
      data-test="umbral-fuera-punta"
    >
      <line
        :x1="xInicio"
        :x2="xFin"
        :y1="posicionYFueraPunta"
        :y2="posicionYFueraPunta"
        stroke="var(--color-dm-text-muted, #94a3b8)"
        stroke-width="1.5"
        stroke-dasharray="6 4"
        stroke-opacity="0.8"
      />
      <text
        :x="xFin - 6"
        :y="posicionYFueraPunta - 4"
        text-anchor="end"
        class="fill-dm-text-muted text-[10px] font-semibold tracking-wider select-none pointer-events-none"
      >
        Fuera de Punta: {{ formatearPotencia(umbralFueraPuntaW ?? null) }}
      </text>
    </g>

    <!-- Umbral Punta -->
    <g v-if="umbralPuntaVisible && posicionYPunta !== null" data-test="umbral-punta">
      <line
        :x1="xInicio"
        :x2="xFin"
        :y1="posicionYPunta"
        :y2="posicionYPunta"
        stroke="var(--color-dm-warning, #f59e0b)"
        stroke-width="1.5"
        stroke-dasharray="6 4"
        stroke-opacity="0.9"
      />
      <text
        :x="xFin - 6"
        :y="posicionYPunta - 4"
        text-anchor="end"
        class="fill-dm-warning text-[10px] font-bold tracking-wider select-none pointer-events-none"
      >
        Punta (18-23h): {{ formatearPotencia(umbralPuntaW ?? null) }}
      </text>
    </g>
  </g>
</template>

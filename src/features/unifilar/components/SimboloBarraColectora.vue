<script setup lang="ts">
import type { BarraTGBTInfo } from '@/features/unifilar/types/unifilar'

defineProps<{
  x: number
  y: number
  ancho: number
  info: BarraTGBTInfo
  activo?: boolean
}>()

const emit = defineEmits<{
  (e: 'click'): void
}>()
</script>

<template>
  <g
    :transform="`translate(${x}, ${y})`"
    class="cursor-pointer transition-opacity hover:opacity-90"
    @click="emit('click')"
  >
    <!-- Barra Colectora Principal (Línea Gruesa Sólida de Cobre) -->
    <!-- Sombra/Glow de fondo -->
    <line
      :x1="-ancho / 2"
      y1="0"
      :x2="ancho / 2"
      y2="0"
      stroke="#0284c7"
      stroke-width="12"
      stroke-linecap="round"
      opacity="0.2"
    />
    <!-- Barra sólida -->
    <line
      :x1="-ancho / 2"
      y1="0"
      :x2="ancho / 2"
      y2="0"
      stroke="#0284c7"
      stroke-width="6"
      stroke-linecap="round"
    />

    <!-- Placa de Identificación / Acotación de Barra -->
    <g transform="translate(0, -16)">
      <rect
        x="-140"
        y="-12"
        width="280"
        height="22"
        rx="4"
        class="fill-dm-surface-0/90 stroke-dm-primary/30"
        :class="{ 'stroke-dm-primary stroke-2': activo }"
      />
      <text
        x="0"
        y="3"
        text-anchor="middle"
        font-size="10"
        font-weight="bold"
        class="fill-dm-text-0 font-mono select-none"
      >
        BARRA PPAL. {{ info.tag }} · {{ info.tension_nominal_V }}V · In:
        {{ info.corriente_barra_A }}A · Icw: {{ info.icw_kA }}kA
      </text>
    </g>

    <title>
      {{ info.tag }}: {{ info.fases }} · {{ info.tension_nominal_V }}V (In:
      {{ info.corriente_barra_A }}A)
    </title>
  </g>
</template>

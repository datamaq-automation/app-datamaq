<script setup lang="ts">
withDefaults(
  defineProps<{
    id: string
    idHover?: string
    colorVar?: string
    opacidadInicio?: number
    opacidadFin?: number
  }>(),
  {
    idHover: undefined,
    colorVar: 'var(--color-dm-primary)',
    opacidadInicio: 0.95,
    opacidadFin: 0.65,
  },
)
</script>

<template>
  <defs>
    <linearGradient :id="id" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" :stop-color="colorVar" :stop-opacity="opacidadInicio" />
      <stop offset="100%" :stop-color="colorVar" :stop-opacity="opacidadFin" />
    </linearGradient>
    <linearGradient v-if="idHover" :id="idHover" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" :stop-color="colorVar" stop-opacity="1" />
      <stop offset="100%" :stop-color="colorVar" stop-opacity="0.85" />
    </linearGradient>
  </defs>
</template>

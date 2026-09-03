<script setup lang="ts">
withDefaults(
  defineProps<{
    puntos: string
    colorVar?: string
    grosor: number
    clase?: string
    dasharray?: string
  }>(),
  {
    colorVar: undefined,
    clase: '',
    dasharray: undefined,
  },
)
</script>

<template>
  <polyline
    :points="puntos"
    fill="none"
    :stroke="colorVar"
    :stroke-width="grosor"
    stroke-linecap="round"
    stroke-linejoin="round"
    :stroke-dasharray="dasharray"
    :class="clase"
  />
</template>

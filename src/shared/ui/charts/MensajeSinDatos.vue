<script setup lang="ts">
withDefaults(
  defineProps<{
    tieneDatos: boolean
    ancho: number
    alto: number
    texto?: string
  }>(),
  {
    texto: 'Sin datos',
  },
)
</script>

<template>
  <text
    v-if="!tieneDatos"
    :x="ancho / 2"
    :y="alto / 2"
    text-anchor="middle"
    class="fill-dm-text-muted text-sm font-medium select-none"
  >
    {{ texto }}
  </text>
</template>

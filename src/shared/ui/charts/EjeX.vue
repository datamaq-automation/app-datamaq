<script setup lang="ts">
import type { MarcaEjeX } from '@/shared/charts/escalas'

withDefaults(
  defineProps<{
    marcas: MarcaEjeX[]
    paddingLeft: number
    paddingRight: number
    anchoGrafico: number
    yBase: number
    yTexto: number
    tieneDatos?: boolean
    claseEje?: string
  }>(),
  {
    tieneDatos: true,
    claseEje: 'eje-x',
  },
)
</script>

<template>
  <g v-if="tieneDatos" :class="claseEje">
    <line
      :x1="paddingLeft"
      :y1="yBase"
      :x2="anchoGrafico - paddingRight"
      :y2="yBase"
      stroke="currentColor"
      class="stroke-dm-text-0/20"
      stroke-width="1.5"
    />
    <text
      v-for="(marca, idx) in marcas"
      :key="idx"
      :x="marca.x.toFixed(1)"
      :y="yTexto"
      text-anchor="middle"
      font-size="10"
      font-weight="500"
      class="fill-dm-text-muted select-none"
    >
      {{ marca.etiqueta }}
    </text>
  </g>
</template>

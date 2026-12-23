<script setup lang="ts">
import type { NivelEjeY } from '@/shared/charts/escalas'

withDefaults(
  defineProps<{
    niveles: NivelEjeY[]
    paddingLeft: number
    anchoGrafico: number
    paddingRight: number
    claseGrilla?: string
  }>(),
  {
    claseGrilla: 'grilla-y',
  },
)
</script>

<template>
  <g :class="claseGrilla">
    <g v-for="nivel in niveles" :key="nivel.y">
      <line
        :x1="paddingLeft"
        :y1="nivel.y.toFixed(1)"
        :x2="anchoGrafico - paddingRight"
        :y2="nivel.y.toFixed(1)"
        stroke="currentColor"
        class="stroke-dm-text-0/10"
        stroke-dasharray="3 3"
        stroke-width="1"
      />
      <text
        :x="paddingLeft - 8"
        :y="(nivel.y + 3.5).toFixed(1)"
        text-anchor="end"
        font-size="11"
        font-weight="500"
        class="fill-dm-text-muted select-none"
      >
        {{ nivel.etiqueta }}
      </text>
    </g>
  </g>
</template>

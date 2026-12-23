<script setup lang="ts">
import { computed } from 'vue'

import { formatearPotencia } from '@/shared/utils/format'

const props = defineProps<{
  xInicio: number
  xFin: number
  umbralFueraPuntaW: number | null | undefined
  umbralPuntaW: number | null | undefined
  calcularY: (valor: number | null) => number
  paddingTop: number
  plotHeight: number
}>()

const posicionYPunta = computed(() => {
  if (props.umbralPuntaW == null || props.umbralPuntaW <= 0) return null
  return props.calcularY(props.umbralPuntaW)
})

const umbralPuntaVisible = computed(() => {
  if (posicionYPunta.value === null) return false
  return (
    posicionYPunta.value >= props.paddingTop &&
    posicionYPunta.value <= props.paddingTop + props.plotHeight
  )
})

const posicionYFueraPunta = computed(() => {
  if (props.umbralFueraPuntaW == null || props.umbralFueraPuntaW <= 0) return null
  return props.calcularY(props.umbralFueraPuntaW)
})

const umbralFueraPuntaVisible = computed(() => {
  if (posicionYFueraPunta.value === null) return false
  return (
    posicionYFueraPunta.value >= props.paddingTop &&
    posicionYFueraPunta.value <= props.paddingTop + props.plotHeight
  )
})

// Con los dos límites iguales o muy cercanos, el rótulo del más bajo va debajo de su línea.
const SEPARACION_ROTULOS = 14
const rotuloFueraPuntaY = computed(() => {
  const fuera = posicionYFueraPunta.value ?? 0
  const punta = umbralPuntaVisible.value ? posicionYPunta.value : null
  const chocan = punta !== null && Math.abs(fuera - punta) < SEPARACION_ROTULOS
  return chocan && fuera >= punta ? fuera + 12 : fuera - 4
})
const rotuloPuntaY = computed(() => {
  const punta = posicionYPunta.value ?? 0
  const fuera = umbralFueraPuntaVisible.value ? posicionYFueraPunta.value : null
  const chocan = fuera !== null && Math.abs(fuera - punta) < SEPARACION_ROTULOS
  return chocan && punta > fuera ? punta + 12 : punta - 4
})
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
        :y="rotuloFueraPuntaY"
        text-anchor="end"
        class="fill-dm-text-muted text-[11px] font-semibold tracking-wider select-none pointer-events-none"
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
        :y="rotuloPuntaY"
        text-anchor="end"
        class="fill-dm-warning text-[11px] font-bold tracking-wider select-none pointer-events-none"
      >
        Punta (18-23h): {{ formatearPotencia(umbralPuntaW ?? null) }}
      </text>
    </g>
  </g>
</template>

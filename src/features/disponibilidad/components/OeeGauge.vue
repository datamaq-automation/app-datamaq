<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    porcentaje: number
    tamano?: number
  }>(),
  {
    tamano: 180,
  },
)

const porcentajeClamped = computed(() => Math.min(100, Math.max(0, props.porcentaje)))

const colorGauge = computed(() => {
  if (porcentajeClamped.value >= 85) return '#10b981' // dm-success
  if (porcentajeClamped.value >= 70) return '#f59e0b' // dm-warning
  return '#ef4444' // dm-danger
})

const etiquetaNormativa = computed(() => {
  if (porcentajeClamped.value >= 85) return 'Clase Mundial'
  if (porcentajeClamped.value >= 70) return 'Aceptable'
  return 'Crítico'
})

const claseNormativa = computed(() => {
  if (porcentajeClamped.value >= 85) return 'bg-dm-success/15 text-dm-success border-dm-success/30'
  if (porcentajeClamped.value >= 70) return 'bg-dm-warning/15 text-dm-warning border-dm-warning/30'
  return 'bg-dm-danger/15 text-dm-danger border-dm-danger/30'
})

// Semicírculo r = 70, centro (90, 85). Arco = pi * 70 ≈ 219.91
const radio = 70
const longitudArco = Math.PI * radio
const dashoffset = computed(() => {
  return longitudArco * (1 - porcentajeClamped.value / 100)
})
</script>

<template>
  <div data-test="oee-gauge" class="flex flex-col items-center justify-center p-2">
    <div class="relative flex items-center justify-center">
      <svg :width="tamano" :height="tamano * 0.65" viewBox="0 0 180 115" class="overflow-visible">
        <!-- Arco de Fondo -->
        <path
          d="M 20 90 A 70 70 0 0 1 160 90"
          fill="none"
          stroke="currentColor"
          class="text-neutral-800"
          stroke-width="12"
          stroke-linecap="round"
        />

        <!-- Arco de Progreso con Color Normativo -->
        <path
          d="M 20 90 A 70 70 0 0 1 160 90"
          fill="none"
          :stroke="colorGauge"
          stroke-width="12"
          stroke-linecap="round"
          :stroke-dasharray="longitudArco"
          :stroke-dashoffset="dashoffset"
          class="transition-all duration-700 ease-out"
        />
      </svg>

      <!-- Indicador central de porcentaje -->
      <div class="absolute bottom-1 flex flex-col items-center">
        <span
          data-test="oee-porcentaje"
          class="text-2xl sm:text-3xl font-extrabold tracking-tight text-dm-text-0"
        >
          {{ porcentajeClamped.toFixed(1) }}%
        </span>
        <span class="text-[10px] font-medium tracking-wide uppercase text-dm-text-muted">
          Disponibilidad
        </span>
      </div>
    </div>

    <!-- Badge Normativo OEE -->
    <span
      data-test="oee-badge-normativo"
      class="mt-2 inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold"
      :class="claseNormativa"
    >
      {{ etiquetaNormativa }}
    </span>
  </div>
</template>

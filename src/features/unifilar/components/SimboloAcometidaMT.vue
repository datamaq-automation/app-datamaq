<script setup lang="ts">
defineProps<{
  x: number
  y: number
  tensionV: number
  frecuenciaHz: number
  activo?: boolean
}>()

const emit = defineEmits<{
  (e: 'click'): void
}>()
</script>

<template>
  <g
    :transform="`translate(${x}, ${y})`"
    class="cursor-pointer transition-transform hover:scale-105"
    @click="emit('click')"
  >
    <!-- Marco de Selección / Hover -->
    <rect
      x="-110"
      y="-35"
      width="220"
      height="70"
      rx="8"
      class="fill-dm-surface-0/70 stroke-amber-500/30 transition-all hover:stroke-amber-500 hover:fill-dm-surface-1/50"
      :class="{ 'stroke-amber-400 stroke-2 fill-amber-500/10': activo }"
    />

    <!-- Símbolo Fuente de Alimentación Red Externa MT -->
    <circle cx="-65" cy="0" r="14" fill="none" stroke="#f59e0b" stroke-width="2" />
    <path d="M -73 0 Q -69 -8, -65 0 T -57 0" fill="none" stroke="#f59e0b" stroke-width="2" />

    <!-- Textos Técnicos -->
    <text
      x="-42"
      y="-6"
      font-size="11"
      font-weight="bold"
      class="fill-dm-text-0 font-mono select-none"
    >
      Acometida Red Externa MT
    </text>
    <text x="-42" y="12" font-size="10" class="fill-amber-500 font-mono font-medium select-none">
      {{ (tensionV / 1000).toFixed(1) }} kV · {{ frecuenciaHz }} Hz · Trifásica
    </text>

    <!-- Conector de Salida Inferior hacia Trafo -->
    <line x1="0" y1="35" x2="0" y2="45" stroke="#f59e0b" stroke-width="2.5" />
    <circle cx="0" cy="35" r="3" fill="#f59e0b" />

    <title>Acometida Media Tensión: {{ tensionV }} V / {{ frecuenciaHz }} Hz</title>
  </g>
</template>

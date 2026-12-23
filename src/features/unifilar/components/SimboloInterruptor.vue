<script setup lang="ts">
import { computed } from 'vue'
import type { EstadoInterruptor } from '@/features/unifilar/types/unifilar'

const props = withDefaults(
  defineProps<{
    x: number
    y: number
    estado?: EstadoInterruptor
    tag?: string
    inA?: number
    activo?: boolean
  }>(),
  {
    estado: 'cerrado',
    tag: '',
    inA: undefined,
    activo: false,
  },
)

const emit = defineEmits<{
  (e: 'click'): void
}>()

const colorEstado = computed(() => {
  switch (props.estado) {
    case 'cerrado':
      return '#ef4444' // Rojo IEC (Cerrado / Con Tensión / En Servicio)
    case 'abierto':
      return '#10b981' // Verde IEC (Abierto / Desconectado / Seguro)
    case 'trip':
      return 'var(--color-dm-warning)' // Amarillo (Disparo por Falla)
    default:
      return '#94a3b8'
  }
})

const textoEstado = computed(() => {
  switch (props.estado) {
    case 'cerrado':
      return 'CERRADO (EN SERVICIO)'
    case 'abierto':
      return 'ABIERTO (SEGURO)'
    case 'trip':
      return 'DISPARO (FALLA)'
    default:
      return 'DESCONOCIDO'
  }
})
</script>

<template>
  <g
    :transform="`translate(${x}, ${y})`"
    class="cursor-pointer transition-transform hover:scale-105"
    @click="emit('click')"
  >
    <!-- Marco de Selección / Hover -->
    <rect
      x="-35"
      y="-25"
      width="70"
      height="50"
      rx="6"
      class="fill-transparent stroke-transparent transition-all hover:stroke-dm-primary/30 hover:fill-dm-surface-1/40"
      :class="{ 'stroke-dm-primary stroke-2 fill-dm-primary/10': activo }"
    />

    <!-- Terminal Superior -->
    <line x1="0" y1="-25" x2="0" y2="-12" stroke="#94a3b8" stroke-width="2.5" />
    <circle cx="0" cy="-12" r="3" fill="#94a3b8" />

    <!-- Contacto Móvil (IEC 60617) -->
    <!-- Si está cerrado: línea vertical conectada con cuadrito de corte -->
    <line
      v-if="estado === 'cerrado'"
      x1="0"
      y1="-12"
      x2="0"
      y2="12"
      :stroke="colorEstado"
      stroke-width="3"
      stroke-linecap="round"
    />
    <!-- Si está abierto: línea en ángulo -->
    <line
      v-else-if="estado === 'abierto'"
      x1="0"
      y1="12"
      x2="14"
      y2="-10"
      :stroke="colorEstado"
      stroke-width="3"
      stroke-linecap="round"
    />
    <!-- Si está disparado: línea quebrada con cruz -->
    <g v-else>
      <line
        x1="0"
        y1="12"
        x2="12"
        y2="-8"
        :stroke="colorEstado"
        stroke-width="3"
        stroke-linecap="round"
      />
      <line x1="8" y1="-12" x2="16" y2="-4" stroke="var(--color-dm-warning)" stroke-width="2" />
      <line x1="16" y1="-12" x2="8" y2="-4" stroke="var(--color-dm-warning)" stroke-width="2" />
    </g>

    <!-- Símbolo de Disparador Termomagnético (IEC 60617) -->
    <rect
      x="-8"
      y="-4"
      width="16"
      height="8"
      fill="none"
      :stroke="colorEstado"
      stroke-width="1.5"
      rx="1"
    />

    <!-- Terminal Inferior -->
    <circle cx="0" cy="12" r="3" fill="#94a3b8" />
    <line x1="0" y1="12" x2="0" y2="25" stroke="#94a3b8" stroke-width="2.5" />

    <!-- Tag e Info de Calibre -->
    <text
      x="-12"
      y="2"
      text-anchor="end"
      font-size="10"
      font-weight="bold"
      class="fill-dm-text-0 select-none font-mono"
    >
      {{ tag }}
    </text>
    <text
      v-if="inA"
      x="12"
      y="2"
      text-anchor="start"
      font-size="9"
      class="fill-dm-text-muted select-none font-mono"
    >
      {{ inA }}A
    </text>

    <!-- Tooltip SVG nativo -->
    <title>{{ tag }}: {{ textoEstado }}</title>
  </g>
</template>

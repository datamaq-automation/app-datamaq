<script setup lang="ts">
import type { BancoCapacitoresInfo } from '@/features/unifilar/types/unifilar'
import SimboloInterruptor from '@/features/unifilar/components/SimboloInterruptor.vue'

defineProps<{
  x: number
  y: number
  info: BancoCapacitoresInfo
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
      x="-65"
      y="-25"
      width="130"
      height="195"
      rx="8"
      class="fill-dm-surface-0/60 stroke-dm-text-0/10 transition-all hover:stroke-dm-primary/40 hover:fill-dm-surface-1/40"
      :class="{ 'stroke-dm-primary stroke-2 fill-dm-primary/10': activo }"
    />

    <!-- Derivación desde Barra Superior -->
    <line x1="0" y1="-25" x2="0" y2="0" stroke="#0284c7" stroke-width="2.5" />
    <circle cx="0" cy="-25" r="3.5" fill="#0284c7" />

    <!-- Interruptor de Maniobra / Protección Q-CAP -->
    <SimboloInterruptor
      :x="0"
      :y="25"
      :estado="info.estado_interruptor"
      :tag="info.tag"
      :in-a="info.in_A"
      :activo="activo"
    />

    <!-- Conector Intermedio -->
    <line x1="0" y1="50" x2="0" y2="70" stroke="#0284c7" stroke-width="2" />

    <!-- Símbolo de Reactancia de Desintonía (Inductancia en serie - IEC 60617) -->
    <g transform="translate(0, 80)">
      <path d="M 0 -10 Q 6 -5, 0 0 Q 6 5, 0 10" fill="none" stroke="#0284c7" stroke-width="2.5" />
      <text x="12" y="3" font-size="8.5" class="fill-dm-text-muted font-mono select-none">
        {{ info.reactancia_desintonia_hz }} Hz
      </text>
    </g>

    <line x1="0" y1="90" x2="0" y2="105" stroke="#0284c7" stroke-width="2" />

    <!-- Símbolo de Condensador Trifásico / Banco (IEC 60617) -->
    <g transform="translate(0, 115)">
      <!-- Placa superior -->
      <line x1="-16" y1="0" x2="16" y2="0" stroke="#0284c7" stroke-width="3" />
      <!-- Placa inferior -->
      <line x1="-16" y1="6" x2="16" y2="6" stroke="#0284c7" stroke-width="3" />
      <!-- Flecha diagonal de ajuste/escalones automáticos -->
      <line x1="-14" y1="14" x2="14" y2="-8" stroke="#0284c7" stroke-width="1.5" />
      <polygon points="14,-8 9,-8 14,-3" fill="#0284c7" />

      <!-- Puesta a tierra -->
      <line x1="0" y1="6" x2="0" y2="18" stroke="#94a3b8" stroke-width="2" />
      <line x1="-8" y1="18" x2="8" y2="18" stroke="#94a3b8" stroke-width="2" />
      <line x1="-5" y1="21" x2="5" y2="21" stroke="#94a3b8" stroke-width="1.5" />
      <line x1="-2" y1="24" x2="2" y2="24" stroke="#94a3b8" stroke-width="1" />
    </g>

    <!-- Rótulo de Potencia Reactiva -->
    <text
      x="0"
      y="155"
      text-anchor="middle"
      font-size="10"
      font-weight="bold"
      class="fill-emerald-500 font-mono select-none"
    >
      {{ info.potencia_kvar }} kVAr
    </text>
    <text x="0" y="166" text-anchor="middle" font-size="8.5" class="fill-dm-text-muted select-none">
      Compensación Automática
    </text>

    <title>
      Banco de Capacitores {{ info.tag }}: {{ info.potencia_kvar }} kVAr ({{
        info.reactancia_desintonia_hz
      }}
      Hz)
    </title>
  </g>
</template>

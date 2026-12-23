<script setup lang="ts">
import { computed } from 'vue'

import type { TrafoInfo } from '@/shared/electrotecnia/tipos'

/**
 * `info` es opcional porque el backend real no garantiza por nodo los atributos completos de placa
 * del transformador (kVA, grupo de conexión, ucc%): `metadatos_placa` es un registro opaco y solo
 * algunos nodos lo traen con los campos que `trafoInfoDeNodo` exige para reconstruir un `TrafoInfo`.
 * Sin `info` el símbolo se recorta a la forma IEC 60617 + `nombre`.
 */
const props = withDefaults(
  defineProps<{
    x: number
    y: number
    nombre?: string
    info?: TrafoInfo
    activo?: boolean
  }>(),
  { nombre: 'Transformador', info: undefined, activo: false },
)

// El marco crece hacia la izquierda con el identificador, que termina en x = -28.
const izquierda = computed(
  () => -Math.max(90, 28 + Math.ceil((props.info?.tag ?? props.nombre).length * 6.7) + 10),
)

const emit = defineEmits<{
  (e: 'click'): void
}>()
</script>

<template>
  <g
    :transform="`translate(${x}, ${y})`"
    class="cursor-pointer transition-colors"
    @click="emit('click')"
  >
    <!-- Marco de Selección / Hover -->
    <rect
      :x="izquierda"
      y="-45"
      :width="(info ? 180 : 90) - izquierda - (info ? 0 : 30)"
      height="90"
      rx="8"
      class="fill-dm-surface-0/60 stroke-dm-text-0/10 transition-all hover:stroke-dm-primary/40 hover:fill-dm-surface-1/40"
      :class="{ 'stroke-dm-primary stroke-2 fill-dm-primary/10': activo }"
    />

    <!-- Entrada Superior (MT) -->
    <line x1="0" y1="-45" x2="0" y2="-20" stroke="var(--color-dm-warning)" stroke-width="2.5" />

    <!-- Símbolo IEC 60617: Dos círculos secantes -->
    <!-- Círculo Primario MT -->
    <circle
      cx="0"
      cy="-10"
      r="16"
      fill="none"
      stroke="var(--color-dm-warning)"
      stroke-width="2.5"
    />
    <!-- Círculo Secundario BT -->
    <circle cx="0" cy="10" r="16" fill="none" stroke="#0284c7" stroke-width="2.5" />

    <!-- Salida Inferior (BT) -->
    <line x1="0" y1="26" x2="0" y2="45" stroke="#0284c7" stroke-width="2.5" />

    <!-- Etiquetas Técnicas Laterales -->
    <!-- Lado Izquierdo: Identificador y Potencia -->
    <text
      x="-28"
      :y="info ? -5 : 5"
      text-anchor="end"
      font-size="11"
      font-weight="bold"
      class="fill-dm-text-0 font-mono select-none"
    >
      {{ info?.tag ?? nombre }}
    </text>
    <text
      v-if="info"
      x="-28"
      y="10"
      text-anchor="end"
      font-size="10"
      class="fill-dm-warning font-semibold font-mono select-none"
    >
      {{ info.potencia_kVA }} kVA
    </text>

    <!-- Lado Derecho: Grupo Vectorial y Relación de Tensión (solo con datos del mock detallado) -->
    <template v-if="info">
      <text
        x="28"
        y="-5"
        text-anchor="start"
        font-size="10"
        class="fill-dm-text-0 font-mono select-none"
      >
        {{ info.grupo_conexion }}
      </text>
      <text
        x="28"
        y="10"
        text-anchor="start"
        font-size="9"
        class="fill-dm-text-muted font-mono select-none"
      >
        {{ (info.tension_primaria_V / 1000).toFixed(1) }} /
        {{ (info.tension_secundaria_V / 1000).toFixed(1) }} kV · ucc {{ info.ucc_porcentaje }}%
      </text>
    </template>

    <title v-if="info">
      Transformador {{ info.tag }}: {{ info.potencia_kVA }} kVA ({{ info.grupo_conexion }})
    </title>
    <title v-else>Transformador {{ nombre }}</title>
  </g>
</template>

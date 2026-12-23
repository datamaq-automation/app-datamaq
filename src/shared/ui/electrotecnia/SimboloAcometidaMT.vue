<script setup lang="ts">
import { computed } from 'vue'

/**
 * `tensionV`/`frecuenciaHz` son opcionales porque el backend real solo garantiza `nivel_tension`
 * (`"MT" | "BT"`) y `tension_nominal_V` por nodo, no la frecuencia exacta; los nodos de producción
 * aún pueden llegar sin esos campos. Sin tensión el símbolo se recorta a la forma geométrica IEC +
 * nombre, sin la fila de detalle técnico.
 */
const props = withDefaults(
  defineProps<{
    x: number
    y: number
    nombre?: string
    tensionV?: number
    frecuenciaHz?: number
    activo?: boolean
  }>(),
  {
    nombre: 'Acometida Red Externa MT',
    tensionV: undefined,
    frecuenciaHz: undefined,
    activo: false,
  },
)

// El marco crece con el nombre (≈6,7 px por carácter), que arranca en x = -42.
const ancho = computed(() => Math.max(220, 68 + Math.ceil(props.nombre.length * 6.7) + 10))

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
      x="-110"
      y="-35"
      :width="ancho"
      height="70"
      rx="8"
      class="fill-dm-surface-0/70 stroke-dm-warning/30 transition-all hover:stroke-dm-warning hover:fill-dm-surface-1/50"
      :class="{ 'stroke-dm-warning stroke-2 fill-dm-warning/10': activo }"
    />

    <!-- Símbolo Fuente de Alimentación Red Externa MT -->
    <circle cx="-65" cy="0" r="14" fill="none" stroke="var(--color-dm-warning)" stroke-width="2" />
    <path
      d="M -73 0 Q -69 -8, -65 0 T -57 0"
      fill="none"
      stroke="var(--color-dm-warning)"
      stroke-width="2"
    />

    <!-- Textos Técnicos -->
    <text
      x="-42"
      :y="tensionV != null ? -6 : 4"
      font-size="11"
      font-weight="bold"
      class="fill-dm-text-0 font-mono select-none"
    >
      {{ nombre }}
    </text>
    <text
      v-if="tensionV != null"
      x="-42"
      y="12"
      font-size="10"
      class="fill-dm-warning font-mono font-medium select-none"
    >
      {{ (tensionV / 1000).toFixed(1) }} kV<template v-if="frecuenciaHz != null">
        · {{ frecuenciaHz }} Hz</template
      >
    </text>

    <!-- Conector de Salida Inferior hacia Trafo -->
    <line x1="0" y1="35" x2="0" y2="45" stroke="var(--color-dm-warning)" stroke-width="2.5" />
    <circle cx="0" cy="35" r="3" fill="var(--color-dm-warning)" />

    <title>
      {{ nombre }}<template v-if="tensionV != null">: {{ tensionV }} V</template ><template
      v-if="frecuenciaHz != null"> / {{ frecuenciaHz }} Hz</template>
    </title>
  </g>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ConfianzaInferida } from '@/core/types/maquina'

const props = withDefaults(
  defineProps<{
    confianza?: ConfianzaInferida
    texto?: string
    mostrarNivel?: boolean
  }>(),
  {
    confianza: 'alta',
    texto: 'Nueva máquina detectada por telemetría',
    mostrarNivel: true,
  },
)

const clasesConfianza = computed(() => {
  switch (props.confianza) {
    case 'alta':
      return 'border-dm-success/30 bg-dm-success/15 text-dm-success'
    case 'media':
      return 'border-dm-warning/30 bg-dm-warning/15 text-dm-warning'
    case 'baja':
    default:
      return 'border-dm-text-muted/30 bg-dm-text-muted/15 text-dm-text-muted'
  }
})

const etiquetaConfianza = computed(() => {
  switch (props.confianza) {
    case 'alta':
      return 'Confianza alta'
    case 'media':
      return 'Confianza media'
    case 'baja':
    default:
      return 'Confianza baja'
  }
})
</script>

<template>
  <div
    data-test="badge-maquina-inferida"
    class="inline-flex items-center gap-2 rounded-lg border px-3 py-1 text-xs font-semibold shadow-xs transition-colors"
    :class="clasesConfianza"
    role="status"
    aria-live="polite"
  >
    <span class="inline-block h-2 w-2 rounded-full bg-current opacity-80" aria-hidden="true" />
    <span>{{ texto }}</span>
    <span
      v-if="mostrarNivel"
      data-test="badge-confianza"
      class="rounded px-1.5 py-0.5 text-[10px] uppercase font-bold tracking-wider bg-black/20"
    >
      {{ etiquetaConfianza }}
    </span>
  </div>
</template>

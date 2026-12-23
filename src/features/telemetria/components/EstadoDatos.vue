<script setup lang="ts">
import { computed } from 'vue'

import type { EstadoConexion } from '@/core/types/websocket'
import { useEdadLectura } from '@/shared/composables/useEdadLectura'
import { EDAD_SIN_DATOS_NUEVOS_MS } from '@/shared/config/constants'

/**
 * Único indicador de estado del Dashboard: junta el enlace y la edad de la última lectura.
 * «En vivo» exige las dos cosas: enlace activo y lectura reciente. Entre una lectura y la siguiente
 * del medidor dice «Actualizado»: no hay nada que atender hasta `EDAD_SIN_DATOS_NUEVOS_MS`.
 */
const props = defineProps<{
  estado: EstadoConexion
  registradoEn: string | null
}>()

const { edadTexto, obsoleto: pasoElVivo, fechaLectura } = useEdadLectura(() => props.registradoEn)
const { obsoleto: sinDatosNuevos } = useEdadLectura(
  () => props.registradoEn,
  EDAD_SIN_DATOS_NUEVOS_MS,
)

const TONOS = {
  vivo: { texto: 'text-dm-success', punto: 'bg-dm-success' },
  neutro: { texto: 'text-dm-text-0', punto: 'bg-dm-text-muted' },
  aviso: { texto: 'text-dm-warning', punto: 'bg-dm-warning' },
  caido: { texto: 'text-dm-danger', punto: 'bg-dm-danger' },
} as const

const actual = computed((): { etiqueta: string; tono: keyof typeof TONOS } => {
  if (props.estado === 'desconectado') return { etiqueta: 'Fuera de línea', tono: 'caido' }
  if (props.estado === 'conectando') return { etiqueta: 'Reconectando', tono: 'aviso' }
  if (!props.registradoEn) return { etiqueta: 'Sin lecturas', tono: 'aviso' }
  if (sinDatosNuevos.value) return { etiqueta: 'Sin datos nuevos', tono: 'aviso' }
  if (pasoElVivo.value) return { etiqueta: 'Actualizado', tono: 'neutro' }
  return { etiqueta: 'En vivo', tono: 'vivo' }
})
</script>

<template>
  <p class="flex items-center gap-2 text-sm text-dm-text-muted">
    <span class="h-2 w-2 shrink-0 rounded-full" :class="TONOS[actual.tono].punto" />
    <!-- Solo la etiqueta se anuncia: la edad cambia cada segundo. -->
    <span
      role="status"
      data-test="estado-datos"
      class="font-semibold"
      :class="TONOS[actual.tono].texto"
      >{{ actual.etiqueta }}</span
    >
    <span
      v-if="registradoEn"
      data-test="edad-lectura"
      :title="`Última lectura: ${fechaLectura}`"
      class="tabular-nums"
      >{{ edadTexto }}</span
    >
  </p>
</template>

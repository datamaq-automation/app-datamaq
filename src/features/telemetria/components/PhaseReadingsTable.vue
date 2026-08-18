<script setup lang="ts">
import { computed } from 'vue'

import type { LecturaInstantanea } from '@/core/types/telemetria'
import { formatearAmperaje, formatearTension } from '@/shared/utils/format'

const props = defineProps<{
  instantanea: LecturaInstantanea | null
}>()

const filas = computed(() => [
  {
    nombre: 'R',
    tension: formatearTension(props.instantanea?.fase_r?.voltage_V ?? null),
    corriente: formatearAmperaje(props.instantanea?.fase_r?.current_A ?? null),
  },
  {
    nombre: 'S',
    tension: formatearTension(props.instantanea?.fase_s?.voltage_V ?? null),
    corriente: formatearAmperaje(props.instantanea?.fase_s?.current_A ?? null),
  },
  {
    nombre: 'T',
    tension: formatearTension(props.instantanea?.fase_t?.voltage_V ?? null),
    corriente: formatearAmperaje(props.instantanea?.fase_t?.current_A ?? null),
  },
])
</script>

<template>
  <section class="mt-4">
    <h3 class="mb-2 text-sm font-semibold text-dm-text-0">Fases (en vivo)</h3>
    <table class="w-full text-center text-sm">
      <thead>
        <tr class="text-xs uppercase text-dm-text-muted">
          <th scope="col">Fase</th>
          <th scope="col">Tensión</th>
          <th scope="col">Amperaje</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="fila in filas" :key="fila.nombre" class="border-t border-dm-text-0/10">
          <td class="font-semibold text-dm-text-0">{{ fila.nombre }}</td>
          <td :data-test="`tension-${fila.nombre}`" class="font-bold text-dm-text-0">
            {{ fila.tension }}
          </td>
          <td :data-test="`corriente-${fila.nombre}`" class="font-bold text-dm-text-0">
            {{ fila.corriente }}
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { LecturaInstantanea } from '@/core/types/telemetria'
import { formatearAmperaje, formatearTension } from '@/shared/utils/format'

const props = defineProps<{
  instantanea: LecturaInstantanea | null
}>()

const filas = computed(() => {
  const r = props.instantanea?.fase_r
  const s = props.instantanea?.fase_s
  const t = props.instantanea?.fase_t

  return [
    {
      nombre: 'R',
      colorNombre: 'Marrón',
      badgeColor: 'bg-[#854d0e]/20 text-[#d97706] border-[#854d0e]/40',
      tension: formatearTension(r?.voltage_V ?? null),
      corriente: formatearAmperaje(r?.current_A ?? null),
      esStandby:
        r?.voltage_V !== null &&
        r?.voltage_V !== undefined &&
        r.voltage_V > 180 &&
        r?.current_A !== null &&
        r?.current_A !== undefined &&
        r.current_A < 3.0,
      esEstimado: false,
    },
    {
      nombre: 'S',
      colorNombre: 'Negro',
      badgeColor: 'bg-neutral-800 text-neutral-200 border-neutral-600',
      tension: formatearTension(s?.voltage_V ?? null),
      corriente: formatearAmperaje(s?.current_A ?? null),
      esStandby:
        s?.voltage_V !== null &&
        s?.voltage_V !== undefined &&
        s.voltage_V > 180 &&
        s?.current_A !== null &&
        s?.current_A !== undefined &&
        s.current_A < 3.0,
      esEstimado: false,
    },
    {
      nombre: 'T',
      colorNombre: 'Rojo',
      badgeColor: 'bg-red-500/20 text-red-400 border-red-500/40',
      tension: formatearTension(t?.voltage_V ?? null),
      corriente: formatearAmperaje(t?.current_A ?? null),
      esStandby:
        t?.voltage_V !== null &&
        t?.voltage_V !== undefined &&
        t.voltage_V > 180 &&
        t?.current_A !== null &&
        t?.current_A !== undefined &&
        t.current_A < 3.0,
      esEstimado: false,
    },
    {
      nombre: 'N',
      colorNombre: 'Celeste (Neutro)',
      badgeColor: 'bg-sky-500/20 text-sky-400 border-sky-500/40',
      tension: '—',
      corriente: formatearAmperaje(props.instantanea?.corriente_neutro_estimada_A ?? null),
      esStandby: false,
      esEstimado: true,
    },
  ]
})
</script>

<template>
  <section class="mt-4">
    <h3 class="mb-2 text-sm font-semibold text-dm-text-0">Fases y Neutro (en vivo)</h3>
    <table class="w-full text-center text-sm">
      <thead>
        <tr class="text-xs uppercase text-dm-text-muted">
          <th scope="col">Fase / Conductor</th>
          <th scope="col">Tensión</th>
          <th scope="col">Amperaje</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="fila in filas" :key="fila.nombre" class="border-t border-dm-text-0/10">
          <td class="font-semibold text-dm-text-0">
            <div class="flex items-center justify-center">
              <span
                class="inline-flex h-5 w-5 items-center justify-center rounded-full border text-[11px] font-bold"
                :class="fila.badgeColor"
                :title="`Conductor ${fila.nombre} (${fila.colorNombre})`"
              >
                {{ fila.nombre }}
              </span>
            </div>
          </td>
          <td :data-test="`tension-${fila.nombre}`" class="font-bold text-dm-text-0">
            {{ fila.tension }}
          </td>
          <td class="font-bold text-dm-text-0">
            <div class="flex items-center justify-center gap-1.5">
              <span :data-test="`corriente-${fila.nombre}`">{{ fila.corriente }}</span>
              <span
                v-if="fila.esStandby"
                :data-test="`badge-standby-${fila.nombre}`"
                class="rounded bg-dm-text-muted/15 px-1.5 py-0.5 text-[10px] font-semibold text-dm-text-muted"
                title="Tensión nominal sin carga o TI en standby"
              >
                Standby
              </span>
              <span
                v-if="fila.esEstimado"
                :data-test="`badge-estimado-${fila.nombre}`"
                class="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-400"
                title="Corriente de retorno por neutro estimada por suma fasorial"
              >
                Est.
              </span>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

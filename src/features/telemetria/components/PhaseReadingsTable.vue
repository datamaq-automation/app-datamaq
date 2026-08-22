<script setup lang="ts">
import { computed } from 'vue'

import type { LecturaInstantanea } from '@/core/types/telemetria'
import {
  formatearAmperaje,
  formatearPotencia,
  formatearPotenciaReactiva,
  formatearTension,
  formatearTensionNeutro,
} from '@/shared/utils/format'

const props = defineProps<{
  instantanea: LecturaInstantanea | null
  fasesConTi?: string | null
}>()

function tieneTiInstalado(faseLetra: 'R' | 'S' | 'T'): boolean {
  if (!props.fasesConTi) return true
  return props.fasesConTi.toUpperCase().includes(faseLetra)
}

const filas = computed(() => {
  const r = props.instantanea?.fase_r
  const s = props.instantanea?.fase_s
  const t = props.instantanea?.fase_t

  const tieneTiR = tieneTiInstalado('R')
  const tieneTiS = tieneTiInstalado('S')
  const tieneTiT = tieneTiInstalado('T')

  return [
    {
      nombre: 'R',
      colorNombre: 'Marrón',
      badgeColor: 'bg-[#854d0e]/20 text-[#d97706] border-[#854d0e]/40',
      tension: formatearTension(r?.voltage_V ?? null),
      corriente: !tieneTiR ? '—' : formatearAmperaje(r?.current_A ?? null),
      potenciaActiva: !tieneTiR ? '—' : formatearPotencia(r?.net_active_power_W ?? null),
      potenciaReactiva: !tieneTiR
        ? '—'
        : formatearPotenciaReactiva(r?.net_reactive_power_VAR ?? null),
      esStandby:
        tieneTiR &&
        r?.voltage_V !== null &&
        r?.voltage_V !== undefined &&
        r.voltage_V > 180 &&
        r?.current_A !== null &&
        r?.current_A !== undefined &&
        r.current_A < 3.0,
      sinTi: !tieneTiR,
      esEstimado: false,
    },
    {
      nombre: 'S',
      colorNombre: 'Negro',
      badgeColor: 'bg-neutral-800 text-neutral-200 border-neutral-600',
      tension: formatearTension(s?.voltage_V ?? null),
      corriente: !tieneTiS ? '—' : formatearAmperaje(s?.current_A ?? null),
      potenciaActiva: !tieneTiS ? '—' : formatearPotencia(s?.net_active_power_W ?? null),
      potenciaReactiva: !tieneTiS
        ? '—'
        : formatearPotenciaReactiva(s?.net_reactive_power_VAR ?? null),
      esStandby:
        tieneTiS &&
        s?.voltage_V !== null &&
        s?.voltage_V !== undefined &&
        s.voltage_V > 180 &&
        s?.current_A !== null &&
        s?.current_A !== undefined &&
        s.current_A < 3.0,
      sinTi: !tieneTiS,
      esEstimado: false,
    },
    {
      nombre: 'T',
      colorNombre: 'Rojo',
      badgeColor: 'bg-red-500/20 text-red-400 border-red-500/40',
      tension: formatearTension(t?.voltage_V ?? null),
      corriente: !tieneTiT ? '—' : formatearAmperaje(t?.current_A ?? null),
      potenciaActiva: !tieneTiT ? '—' : formatearPotencia(t?.net_active_power_W ?? null),
      potenciaReactiva: !tieneTiT
        ? '—'
        : formatearPotenciaReactiva(t?.net_reactive_power_VAR ?? null),
      esStandby:
        tieneTiT &&
        t?.voltage_V !== null &&
        t?.voltage_V !== undefined &&
        t.voltage_V > 180 &&
        t?.current_A !== null &&
        t?.current_A !== undefined &&
        t.current_A < 3.0,
      sinTi: !tieneTiT,
      esEstimado: false,
    },
    {
      nombre: 'N',
      colorNombre: 'Celeste (Neutro)',
      badgeColor: 'bg-sky-500/20 text-sky-400 border-sky-500/40',
      tension: formatearTensionNeutro(props.instantanea?.tension_neutro_estimada_V ?? null),
      corriente: formatearAmperaje(props.instantanea?.corriente_neutro_estimada_A ?? null),
      potenciaActiva: '—',
      potenciaReactiva: '—',
      esStandby: false,
      sinTi: false,
      esEstimado: true,
    },
  ]
})
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full min-w-105 text-center text-sm">
      <thead>
        <tr class="text-xs uppercase text-dm-text-muted">
          <th scope="col" class="px-2 py-1 whitespace-nowrap">Fase</th>
          <th scope="col" class="px-2 py-1 whitespace-nowrap">Tensión</th>
          <th scope="col" class="px-2 py-1 whitespace-nowrap">Amperaje</th>
          <th scope="col" class="px-2 py-1 whitespace-nowrap">Pot. Activa</th>
          <th scope="col" class="px-2 py-1 whitespace-nowrap">Pot. Reactiva</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="fila in filas" :key="fila.nombre" class="border-t border-dm-text-0/10">
          <td class="px-2 py-2 whitespace-nowrap font-semibold text-dm-text-0">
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
          <td
            :data-test="`tension-${fila.nombre}`"
            class="px-2 py-2 whitespace-nowrap font-bold text-dm-text-0"
          >
            {{ fila.tension }}
          </td>
          <td class="px-2 py-2 whitespace-nowrap font-bold text-dm-text-0">
            <div class="flex items-center justify-center gap-1.5">
              <span :data-test="`corriente-${fila.nombre}`">{{ fila.corriente }}</span>
              <span
                v-if="fila.sinTi"
                :data-test="`badge-sinti-${fila.nombre}`"
                class="rounded bg-dm-text-muted/15 px-1.5 py-0.5 text-[10px] font-semibold text-dm-text-muted"
                title="Transformador de corriente no instalado en esta fase"
              >
                Sin TI
              </span>
              <span
                v-else-if="fila.esStandby"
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
                title="Corriente de retorno por neutro estimada por suma fasorial de Kirchhoff"
              >
                Est.
              </span>
            </div>
          </td>
          <td
            :data-test="`potencia-activa-${fila.nombre}`"
            class="px-2 py-2 whitespace-nowrap font-bold text-dm-text-0"
          >
            {{ fila.potenciaActiva }}
          </td>
          <td
            :data-test="`potencia-reactiva-${fila.nombre}`"
            class="px-2 py-2 whitespace-nowrap font-bold text-dm-text-0"
          >
            {{ fila.potenciaReactiva }}
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

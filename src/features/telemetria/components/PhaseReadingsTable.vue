<script setup lang="ts">
import { computed } from 'vue'

import type { LecturaInstantanea } from '@/core/types/telemetria'
import { esCargaStandby } from '@/features/telemetria/dominio/calidadEnergia'
import {
  esInstalacionMonofasica,
  tieneTiInstalado as tieneTiInstaladoEnFases,
} from '@/features/telemetria/dominio/configuracionFases'
import {
  formatearAmperaje,
  formatearFactorPotencia,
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
  return tieneTiInstaladoEnFases(props.fasesConTi, faseLetra)
}

// Medidor monofásico (domiciliario): un único conductor con TI instalado (p.ej. fasesConTi='R').
// En ese caso las filas S, T y N, la columna "Fase" y el consolidado 3Φ no aportan información
// y se ocultan por completo en lugar de mostrarse con el badge "Sin TI".
const esMonofasico = computed(() => esInstalacionMonofasica(props.fasesConTi))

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
      badgeColor: 'bg-dm-fase-r/20 text-[#d97706] border-dm-fase-r/40',
      tension: formatearTension(r?.voltage_V ?? null),
      corriente: !tieneTiR ? '—' : formatearAmperaje(r?.current_A ?? null),
      potenciaActiva: !tieneTiR ? '—' : formatearPotencia(r?.net_active_power_W ?? null),
      potenciaReactiva: !tieneTiR
        ? '—'
        : formatearPotenciaReactiva(r?.net_reactive_power_VAR ?? null),
      factorPotencia: !tieneTiR ? '—' : formatearFactorPotencia(r?.power_factor ?? null),
      esStandby: tieneTiR && esCargaStandby(r?.voltage_V, r?.current_A),
      sinTi: !tieneTiR,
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
      factorPotencia: !tieneTiS ? '—' : formatearFactorPotencia(s?.power_factor ?? null),
      esStandby: tieneTiS && esCargaStandby(s?.voltage_V, s?.current_A),
      sinTi: !tieneTiS,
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
      factorPotencia: !tieneTiT ? '—' : formatearFactorPotencia(t?.power_factor ?? null),
      esStandby: tieneTiT && esCargaStandby(t?.voltage_V, t?.current_A),
      sinTi: !tieneTiT,
    },
    {
      nombre: 'N',
      colorNombre: 'Celeste (Neutro)',
      badgeColor: 'bg-sky-500/20 text-sky-400 border-sky-500/40',
      tension: formatearTensionNeutro(props.instantanea?.tension_neutro_estimada_V ?? null),
      corriente: formatearAmperaje(props.instantanea?.corriente_neutro_estimada_A ?? null),
      potenciaActiva: '—',
      potenciaReactiva: '—',
      factorPotencia: '—',
      esStandby: false,
      sinTi: false,
    },
  ]
})

// En monofásico solo se conserva la fila de la fase instalada: S, T y N no aportan información.
const filasVisibles = computed(() =>
  esMonofasico.value ? filas.value.filter((f) => !f.sinTi && f.nombre !== 'N') : filas.value,
)

const tensionPromedio = computed(() => {
  const r = props.instantanea?.fase_r?.voltage_V
  const s = props.instantanea?.fase_s?.voltage_V
  const t = props.instantanea?.fase_t?.voltage_V
  const voltajes = [r, s, t].filter(
    (v): v is number => v !== null && v !== undefined && !Number.isNaN(v),
  )
  if (voltajes.length === 0) return null
  return voltajes.reduce((acc, curr) => acc + curr, 0) / voltajes.length
})

const potenciaActivaTotal = computed(() =>
  formatearPotencia(props.instantanea?.potencia_activa_total_W ?? null),
)

const potenciaReactivaTotal = computed(() =>
  formatearPotenciaReactiva(props.instantanea?.potencia_reactiva_total_VAR ?? null),
)

const factorPotenciaTotal = computed(() =>
  formatearFactorPotencia(props.instantanea?.factor_potencia_total ?? null),
)
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full min-w-105 text-center text-sm">
      <thead>
        <tr class="text-xs uppercase text-dm-text-muted">
          <th v-if="!esMonofasico" scope="col" class="px-2 py-1 whitespace-nowrap">Fase</th>
          <th scope="col" class="px-2 py-1 whitespace-nowrap">Tensión</th>
          <th scope="col" class="px-2 py-1 whitespace-nowrap">Amperaje</th>
          <th scope="col" class="px-2 py-1 whitespace-nowrap">Pot. Activa</th>
          <th scope="col" class="px-2 py-1 whitespace-nowrap">Pot. Reactiva</th>
          <th scope="col" class="px-2 py-1 whitespace-nowrap">FP</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="fila in filasVisibles" :key="fila.nombre" class="border-t border-dm-text-0/10">
          <td v-if="!esMonofasico" class="px-2 py-2 whitespace-nowrap font-semibold text-dm-text-0">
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
          <td
            :data-test="`factor-potencia-${fila.nombre}`"
            class="px-2 py-2 whitespace-nowrap font-bold text-dm-text-0"
          >
            {{ fila.factorPotencia }}
          </td>
        </tr>
      </tbody>
      <tfoot v-if="!esMonofasico">
        <tr class="border-t-2 border-dm-text-0/20 bg-dm-surface-1/40 font-bold">
          <td class="px-2 py-2 whitespace-nowrap font-semibold text-dm-text-0">
            <div class="flex items-center justify-center">
              <span
                data-test="badge-fase-total"
                class="inline-flex h-5 w-6 items-center justify-center rounded border border-dm-primary/40 bg-dm-primary/15 text-[10px] font-extrabold text-dm-primary"
                title="Consolidado Trifásico Total (3Φ)"
              >
                3Φ
              </span>
            </div>
          </td>
          <td
            data-test="tension-total"
            class="px-2 py-2 whitespace-nowrap font-bold text-dm-text-0"
          >
            {{ formatearTension(tensionPromedio) }}
          </td>
          <td
            data-test="corriente-total"
            class="px-2 py-2 whitespace-nowrap font-normal text-dm-text-muted"
          >
            —
          </td>
          <td
            data-test="potencia-activa-total"
            class="px-2 py-2 whitespace-nowrap font-bold text-dm-primary"
          >
            {{ potenciaActivaTotal }}
          </td>
          <td
            data-test="potencia-reactiva-total"
            class="px-2 py-2 whitespace-nowrap font-bold text-dm-text-0"
          >
            {{ potenciaReactivaTotal }}
          </td>
          <td
            data-test="factor-potencia-total"
            class="px-2 py-2 whitespace-nowrap font-bold text-dm-text-0"
          >
            {{ factorPotenciaTotal }}
          </td>
        </tr>
      </tfoot>
    </table>
  </div>
</template>

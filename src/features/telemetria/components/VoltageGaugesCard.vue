<script setup lang="ts">
import { computed } from 'vue'

import type { LecturaInstantanea } from '@/core/types/telemetria'
import { formatearTension } from '@/shared/utils/format'

const props = defineProps<{
  instantanea: LecturaInstantanea | null
}>()

const MAX_VOLTAJE = 260
const LONGITUD_ARCO = 141.37 // pi * r (r = 45)

type EstadoTension = 'optimo' | 'advertencia' | 'peligro' | 'vacio'

function obtenerEstado(voltaje: number | null): EstadoTension {
  if (voltaje === null || voltaje === undefined || Number.isNaN(voltaje)) return 'vacio'
  if (voltaje >= 200 && voltaje <= 240) return 'optimo'
  if ((voltaje >= 180 && voltaje < 200) || (voltaje > 240 && voltaje <= 250)) return 'advertencia'
  return 'peligro'
}

function calcularOffsetArco(voltaje: number | null): number {
  if (voltaje === null || voltaje === undefined || Number.isNaN(voltaje)) return LONGITUD_ARCO
  const porcentaje = Math.min(Math.max(voltaje / MAX_VOLTAJE, 0), 1)
  return LONGITUD_ARCO * (1 - porcentaje)
}

const fases = computed(() => {
  const r = props.instantanea?.fase_r?.voltage_V ?? null
  const s = props.instantanea?.fase_s?.voltage_V ?? null
  const t = props.instantanea?.fase_t?.voltage_V ?? null

  return [
    {
      id: 'r',
      nombre: 'Fase R',
      voltaje: r,
      formateado: formatearTension(r),
      estado: obtenerEstado(r),
      offset: calcularOffsetArco(r),
    },
    {
      id: 's',
      nombre: 'Fase S',
      voltaje: s,
      formateado: formatearTension(s),
      estado: obtenerEstado(s),
      offset: calcularOffsetArco(s),
    },
    {
      id: 't',
      nombre: 'Fase T',
      voltaje: t,
      formateado: formatearTension(t),
      estado: obtenerEstado(t),
      offset: calcularOffsetArco(t),
    },
  ]
})

const promedioTrifasico = computed(() => {
  const valores = fases.value.map((f) => f.voltaje).filter((v): v is number => v !== null)
  if (valores.length === 0) return null
  const suma = valores.reduce((acc, curr) => acc + curr, 0)
  return suma / valores.length
})

const desbalanceTrifasico = computed(() => {
  const prom = promedioTrifasico.value
  const valores = fases.value.map((f) => f.voltaje).filter((v): v is number => v !== null)
  if (prom === null || valores.length < 3) return null

  const maxDesviacion = Math.max(...valores.map((v) => Math.abs(v - prom)))
  return (maxDesviacion / prom) * 100
})

const clasesEstado = {
  optimo: 'estado-optimo text-dm-success',
  advertencia: 'estado-advertencia text-dm-warning',
  peligro: 'estado-peligro text-dm-danger',
  vacio: 'estado-vacio text-dm-text-muted',
}

const clasesTrazoEstado = {
  optimo: 'stroke-dm-success',
  advertencia: 'stroke-dm-warning',
  peligro: 'stroke-dm-danger',
  vacio: 'stroke-dm-text-muted/30',
}
</script>

<template>
  <section
    class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-5 shadow-lg backdrop-blur"
    role="region"
    aria-label="Voltajes trifásicos por fase"
  >
    <div class="mb-4 flex items-center justify-between">
      <h2 class="text-lg font-semibold text-dm-text-0">Tensión por fase</h2>
      <span class="text-xs font-medium text-dm-text-muted">Nominal: 220 V</span>
    </div>

    <!-- 3 Relojes de Voltaje -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div
        v-for="fase in fases"
        :key="fase.id"
        :data-test="`gauge-${fase.id}`"
        class="flex flex-col items-center rounded-xl border border-dm-text-0/5 bg-dm-surface-1/50 p-3"
        :class="clasesEstado[fase.estado]"
        :aria-label="`${fase.nombre}: ${fase.formateado}`"
      >
        <span class="text-xs font-bold uppercase tracking-wider text-dm-text-muted">
          {{ fase.nombre }}
        </span>

        <!-- Gráfico de reloj semicircular SVG -->
        <div class="relative my-2 h-20 w-32">
          <svg viewBox="0 0 120 70" class="h-full w-full" role="img" aria-hidden="true">
            <!-- Arco de fondo -->
            <path
              d="M 15 60 A 45 45 0 0 1 105 60"
              fill="none"
              stroke-width="10"
              stroke-linecap="round"
              class="stroke-dm-text-0/10"
            />
            <!-- Arco de progreso coloreado -->
            <path
              d="M 15 60 A 45 45 0 0 1 105 60"
              fill="none"
              stroke-width="10"
              stroke-linecap="round"
              stroke-dasharray="141.37"
              :stroke-dashoffset="fase.offset"
              class="transition-all duration-500 ease-out"
              :class="clasesTrazoEstado[fase.estado]"
            />
          </svg>

          <!-- Valor central en grande -->
          <div class="absolute inset-0 flex flex-col items-center justify-end pb-1">
            <span
              :data-test="`voltaje-${fase.id}`"
              class="text-lg font-extrabold tracking-tight text-dm-text-0"
            >
              {{ fase.formateado }}
            </span>
          </div>
        </div>

        <div class="flex items-center gap-1.5 text-[11px] font-medium text-dm-text-muted">
          <span
            class="h-1.5 w-1.5 rounded-full"
            :class="{
              'bg-dm-success': fase.estado === 'optimo',
              'bg-dm-warning': fase.estado === 'advertencia',
              'bg-dm-danger': fase.estado === 'peligro',
              'bg-dm-text-muted/40': fase.estado === 'vacio',
            }"
          ></span>
          <span>
            {{
              fase.estado === 'optimo'
                ? 'Óptimo'
                : fase.estado === 'advertencia'
                  ? 'Desviado'
                  : fase.estado === 'peligro'
                    ? 'Crítico'
                    : 'Sin datos'
            }}
          </span>
        </div>
      </div>
    </div>

    <!-- Consolidado Trifásico al pie: Promedio y Desbalance -->
    <div
      class="mt-4 flex flex-wrap items-center justify-around gap-2 rounded-xl border border-dm-text-0/5 bg-dm-surface-1/30 px-4 py-2.5 text-center text-xs"
    >
      <div>
        <span class="text-dm-text-muted">Voltaje promedio: </span>
        <strong data-test="voltaje-promedio" class="font-bold text-dm-text-0">
          {{ formatearTension(promedioTrifasico) }}
        </strong>
      </div>
      <div class="h-4 w-px bg-dm-text-0/10"></div>
      <div>
        <span class="text-dm-text-muted">Desbalance: </span>
        <strong
          data-test="desbalance-voltaje"
          class="font-bold"
          :class="
            desbalanceTrifasico !== null && desbalanceTrifasico > 2
              ? 'text-dm-warning'
              : 'text-dm-text-0'
          "
        >
          {{ desbalanceTrifasico !== null ? `${desbalanceTrifasico.toFixed(1)}%` : '—' }}
        </strong>
      </div>
    </div>
  </section>
</template>

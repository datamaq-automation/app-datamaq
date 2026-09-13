<script setup lang="ts">
import { computed } from 'vue'

import type { LecturaInstantanea } from '@/core/types/telemetria'
import {
  clasificarDesbalanceTension,
  clasificarTension,
} from '@/features/telemetria/dominio/calidadEnergia'
import {
  esInstalacionMonofasica,
  fasesInstaladas as fasesConTiInstaladas,
  type FaseLetra,
} from '@/features/telemetria/dominio/configuracionFases'
import { UMBRAL_ENRE_MAX, UMBRAL_ENRE_MIN } from '@/features/telemetria/dominio/umbrales'
import GaugeFase from '@/features/telemetria/components/GaugeFase.vue'
import { formatearTension } from '@/shared/utils/format'

const props = withDefaults(
  defineProps<{
    instantanea: LecturaInstantanea | null
    fasesConTi?: string
  }>(),
  {
    fasesConTi: 'R,S,T',
  },
)

// Escala simétrica centrada en 220 V (180 V a 260 V)
const MIN_V = 180
const MAX_V = 260
const NOMINAL_V = 220
const START_ANGLE = -120
const END_ANGLE = 120
const TOTAL_SWEEP = END_ANGLE - START_ANGLE // 240 degrees

function voltajeAAngulo(voltaje: number | null): number {
  if (voltaje === null || voltaje === undefined || Number.isNaN(voltaje)) return START_ANGLE
  const clamped = Math.min(Math.max(voltaje, MIN_V), MAX_V)
  const ratio = (clamped - MIN_V) / (MAX_V - MIN_V)
  return START_ANGLE + ratio * TOTAL_SWEEP
}

function polarToCartesian(cx: number, cy: number, r: number, angleInDegrees: number) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0
  return {
    x: cx + r * Math.cos(angleInRadians),
    y: cy + r * Math.sin(angleInRadians),
  }
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle)
  const end = polarToCartesian(cx, cy, r, startAngle)
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1'
  return ['M', start.x, start.y, 'A', r, r, 0, largeArcFlag, 0, end.x, end.y].join(' ')
}

const arcFondo = describeArc(100, 100, 78, voltajeAAngulo(MIN_V), voltajeAAngulo(MAX_V))
const arcSubtension = describeArc(
  100,
  100,
  78,
  voltajeAAngulo(MIN_V),
  voltajeAAngulo(UMBRAL_ENRE_MIN),
)
const arcOptimo = describeArc(
  100,
  100,
  78,
  voltajeAAngulo(UMBRAL_ENRE_MIN),
  voltajeAAngulo(UMBRAL_ENRE_MAX),
)
const arcSobretension = describeArc(
  100,
  100,
  78,
  voltajeAAngulo(UMBRAL_ENRE_MAX),
  voltajeAAngulo(MAX_V),
)

// Coordenadas para degradés lineales orientados por tramo
const gradSubtensionCoords = {
  x1: polarToCartesian(100, 100, 78, voltajeAAngulo(MIN_V)).x.toFixed(2),
  y1: polarToCartesian(100, 100, 78, voltajeAAngulo(MIN_V)).y.toFixed(2),
  x2: polarToCartesian(100, 100, 78, voltajeAAngulo(UMBRAL_ENRE_MIN)).x.toFixed(2),
  y2: polarToCartesian(100, 100, 78, voltajeAAngulo(UMBRAL_ENRE_MIN)).y.toFixed(2),
}

const gradSobretensionCoords = {
  x1: polarToCartesian(100, 100, 78, voltajeAAngulo(UMBRAL_ENRE_MAX)).x.toFixed(2),
  y1: polarToCartesian(100, 100, 78, voltajeAAngulo(UMBRAL_ENRE_MAX)).y.toFixed(2),
  x2: polarToCartesian(100, 100, 78, voltajeAAngulo(MAX_V)).x.toFixed(2),
  y2: polarToCartesian(100, 100, 78, voltajeAAngulo(MAX_V)).y.toFixed(2),
}

const fasesInstaladas = computed(() => fasesConTiInstaladas(props.fasesConTi))

const esMonofasico = computed(() => esInstalacionMonofasica(props.fasesConTi))

// Marcas de escala principales simétricas (cada 20 V)
const marcasPrincipales = [180, 200, 220, 240, 260].map((v) => {
  const angulo = voltajeAAngulo(v)
  const p1 = polarToCartesian(100, 100, 84, angulo)
  const p2 = polarToCartesian(100, 100, 72, angulo)
  const textPos = polarToCartesian(100, 100, 60, angulo)
  return { v, p1, p2, textPos }
})

// Marcas secundarias simétricas (cada 5 V intermedias)
const marcasSecundarias = [185, 190, 195, 205, 210, 215, 225, 230, 235, 245, 250, 255].map((v) => {
  const angulo = voltajeAAngulo(v)
  const p1 = polarToCartesian(100, 100, 84, angulo)
  const p2 = polarToCartesian(100, 100, 78, angulo)
  return { p1, p2 }
})

const fases = computed(() => {
  const r = props.instantanea?.fase_r?.voltage_V ?? null
  const s = props.instantanea?.fase_s?.voltage_V ?? null
  const t = props.instantanea?.fase_t?.voltage_V ?? null

  const todas = [
    {
      id: 'r',
      faseKey: 'R' as FaseLetra,
      nombre: 'Fase R',
      voltaje: r,
      formateado: formatearTension(r),
      estado: clasificarTension(r),
      angulo: voltajeAAngulo(r),
    },
    {
      id: 's',
      faseKey: 'S' as FaseLetra,
      nombre: 'Fase S',
      voltaje: s,
      formateado: formatearTension(s),
      estado: clasificarTension(s),
      angulo: voltajeAAngulo(s),
    },
    {
      id: 't',
      faseKey: 'T' as FaseLetra,
      nombre: 'Fase T',
      voltaje: t,
      formateado: formatearTension(t),
      estado: clasificarTension(t),
      angulo: voltajeAAngulo(t),
    },
  ]

  return todas.filter((f) => fasesInstaladas.value.includes(f.faseKey))
})

const promedioTrifasico = computed(() => {
  const valores = fases.value.map((f) => f.voltaje).filter((v): v is number => v !== null)
  if (valores.length === 0) return null
  const suma = valores.reduce((acc, curr) => acc + curr, 0)
  return suma / valores.length
})

// VUR calculado por el backend (SSOT). En instalaciones monofásicas no aplica desbalance.
const desbalanceTrifasico = computed(() => {
  if (esMonofasico.value) return null
  return props.instantanea?.desbalance_tension_porcentaje ?? null
})

const estadoDesbalance = computed(() => {
  if (esMonofasico.value) return 'normal'
  return clasificarDesbalanceTension(desbalanceTrifasico.value)
})
</script>

<template>
  <section
    class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 sm:p-5 shadow-lg backdrop-blur"
    role="region"
    aria-label="Voltajes trifásicos por fase"
  >
    <div class="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 class="text-base sm:text-lg font-semibold text-dm-text-0">Tensión por fase (V_LN)</h2>
        <p class="text-xs text-dm-text-muted">
          Nominal: {{ NOMINAL_V }} V | ENRE: {{ UMBRAL_ENRE_MIN }}–{{ UMBRAL_ENRE_MAX }} V
        </p>
      </div>

      <!-- Badges de Desbalance Trifásico según severidad -->
      <div v-if="estadoDesbalance !== 'normal'" class="flex items-center gap-2">
        <span
          v-if="estadoDesbalance === 'critico'"
          data-test="alerta-desbalance-badge"
          class="inline-flex items-center gap-1.5 rounded-full border border-dm-danger/40 bg-dm-danger/15 px-2.5 py-1 text-xs font-bold text-dm-danger animate-pulse"
        >
          <span class="h-2 w-2 rounded-full bg-dm-danger"></span>
          Desbalance Crítico > 3%
        </span>
        <span
          v-else-if="estadoDesbalance === 'advertencia'"
          data-test="alerta-desbalance-badge"
          class="inline-flex items-center gap-1.5 rounded-full border border-dm-warning/40 bg-dm-warning/15 px-2.5 py-1 text-xs font-bold text-dm-warning"
        >
          <span class="h-2 w-2 rounded-full bg-dm-warning"></span>
          Desbalance > 2%
        </span>
      </div>
    </div>

    <!-- Relojes estilo Gauge con escalado fluido -->
    <div
      class="grid gap-2 sm:gap-4"
      :class="esMonofasico ? 'grid-cols-1 max-w-xs mx-auto' : 'grid-cols-3'"
    >
      <GaugeFase
        v-for="fase in fases"
        :id="fase.id"
        :key="fase.id"
        :nombre="fase.nombre"
        :formateado="fase.formateado"
        :estado="fase.estado"
        :angulo="fase.angulo"
        :arc-fondo="arcFondo"
        :arc-subtension="arcSubtension"
        :arc-optimo="arcOptimo"
        :arc-sobretension="arcSobretension"
        :grad-subtension-coords="gradSubtensionCoords"
        :grad-sobretension-coords="gradSobretensionCoords"
        :marcas-principales="marcasPrincipales"
        :marcas-secundarias="marcasSecundarias"
      />
    </div>

    <!-- Consolidado al pie: Promedio y Desbalance en grid responsivo -->
    <div
      class="mt-4 grid divide-dm-text-0/10 rounded-xl border border-dm-text-0/5 bg-dm-surface-1/30 py-2.5 text-center text-xs"
      :class="esMonofasico ? 'grid-cols-1' : 'grid-cols-2 divide-x'"
    >
      <div class="px-2">
        <span class="text-dm-text-muted">{{ esMonofasico ? 'Tensión Fase: ' : 'Promedio: ' }}</span>
        <strong data-test="voltaje-promedio" class="font-bold text-dm-text-0">
          {{ formatearTension(promedioTrifasico) }}
        </strong>
      </div>
      <div v-if="!esMonofasico" class="px-2">
        <span class="text-dm-text-muted">Desbalance (VUR): </span>
        <strong
          data-test="desbalance-voltaje"
          class="font-bold"
          :class="{
            'text-dm-danger': estadoDesbalance === 'critico',
            'text-dm-warning': estadoDesbalance === 'advertencia',
            'text-dm-text-0': estadoDesbalance === 'normal',
          }"
        >
          {{ desbalanceTrifasico !== null ? `${desbalanceTrifasico.toFixed(2)}%` : '—' }}
        </strong>
      </div>
    </div>
  </section>
</template>

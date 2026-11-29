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
import {
  ETIQUETAS_LINEA,
  ETIQUETAS_FASE,
  resolverNominalAplicable,
} from '@/features/telemetria/dominio/tensionCanonica'
import GaugeFase from '@/features/telemetria/components/GaugeFase.vue'
import { formatearTension } from '@/shared/utils/format'
import { useVoltageScaling } from '@/shared/composables/useVoltageScaling'

const props = withDefaults(
  defineProps<{
    instantanea: LecturaInstantanea | null
    fasesConTi?: string
  }>(),
  {
    fasesConTi: 'R,S,T',
  },
)

const START_ANGLE = -120
const END_ANGLE = 120
const TOTAL_SWEEP = END_ANGLE - START_ANGLE // 240 degrees

// Escalado dinámico: usa nominal correcto según magnitud (LINEA para MT, FASE para BT)
const nominalAplicable = computed(() =>
  resolverNominalAplicable(
    props.instantanea?.magnitud_tension_canonica ?? null,
    props.instantanea?.tension_nominal_V ?? null,
    props.instantanea?.tension_nominal_fase_V ?? null,
  ),
)

const {
  minimo: MIN_V,
  maximo: MAX_V,
  nominal: NOMINAL_V,
} = useVoltageScaling(() => nominalAplicable.value)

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

// Función que depende de MIN_V y MAX_V (computed refs)
function voltajeAAngulo(voltaje: number | null): number {
  if (voltaje === null || voltaje === undefined || Number.isNaN(voltaje)) return START_ANGLE
  const clamped = Math.min(Math.max(voltaje, MIN_V.value), MAX_V.value)
  const ratio = (clamped - MIN_V.value) / (MAX_V.value - MIN_V.value)
  return START_ANGLE + ratio * TOTAL_SWEEP
}

// Umbrales dinámicos: ±10% del nominal para cualquier nivel
const umbralMinDinamico = computed(() => NOMINAL_V.value * 0.9)
const umbralMaxDinamico = computed(() => NOMINAL_V.value * 1.1)

// Arcos de escala (recompute cuando cambia el rango)
const arcFondo = computed(() =>
  describeArc(100, 100, 78, voltajeAAngulo(MIN_V.value), voltajeAAngulo(MAX_V.value)),
)
const arcSubtension = computed(() =>
  describeArc(100, 100, 78, voltajeAAngulo(MIN_V.value), voltajeAAngulo(umbralMinDinamico.value)),
)
const arcOptimo = computed(() =>
  describeArc(
    100,
    100,
    78,
    voltajeAAngulo(umbralMinDinamico.value),
    voltajeAAngulo(umbralMaxDinamico.value),
  ),
)
const arcSobretension = computed(() =>
  describeArc(100, 100, 78, voltajeAAngulo(umbralMaxDinamico.value), voltajeAAngulo(MAX_V.value)),
)

// Coordenadas para degradés lineales (recompute cuando cambia el rango)
const gradSubtensionCoords = computed(() => ({
  x1: polarToCartesian(100, 100, 78, voltajeAAngulo(MIN_V.value)).x.toFixed(2),
  y1: polarToCartesian(100, 100, 78, voltajeAAngulo(MIN_V.value)).y.toFixed(2),
  x2: polarToCartesian(100, 100, 78, voltajeAAngulo(umbralMinDinamico.value)).x.toFixed(2),
  y2: polarToCartesian(100, 100, 78, voltajeAAngulo(umbralMinDinamico.value)).y.toFixed(2),
}))

const gradSobretensionCoords = computed(() => ({
  x1: polarToCartesian(100, 100, 78, voltajeAAngulo(umbralMaxDinamico.value)).x.toFixed(2),
  y1: polarToCartesian(100, 100, 78, voltajeAAngulo(umbralMaxDinamico.value)).y.toFixed(2),
  x2: polarToCartesian(100, 100, 78, voltajeAAngulo(MAX_V.value)).x.toFixed(2),
  y2: polarToCartesian(100, 100, 78, voltajeAAngulo(MAX_V.value)).y.toFixed(2),
}))

const fasesInstaladas = computed(() => fasesConTiInstaladas(props.fasesConTi))

const esMonofasico = computed(() => esInstalacionMonofasica(props.fasesConTi))

// Etiquetas dinámicas según magnitud canónica
const etiquetas = computed(() => {
  const magnitud = props.instantanea?.magnitud_tension_canonica
  if (magnitud === 'LINEA') return ETIQUETAS_LINEA
  return ETIQUETAS_FASE // fallback para FASE, null, o undefined
})

// Título dinámico según magnitud
const tituloTension = computed(() => {
  const magnitud = props.instantanea?.magnitud_tension_canonica
  if (magnitud === 'LINEA') return 'Tensión de Línea (V_LL)'
  return 'Tensión por Fase (V_LN)'
})

// Marcas de escala dinámicas: distribuidas entre MIN_V y MAX_V
const marcasPrincipales = computed(() => {
  const minV = MIN_V.value
  const maxV = MAX_V.value
  const rangos = []

  // Generar 5 marcas principales equidistantes
  for (let i = 0; i < 5; i++) {
    const v = minV + (maxV - minV) * (i / 4)
    const angulo = voltajeAAngulo(v)
    const p1 = polarToCartesian(100, 100, 84, angulo)
    const p2 = polarToCartesian(100, 100, 72, angulo)
    const textPos = polarToCartesian(100, 100, 60, angulo)
    rangos.push({ v: Math.round(v * 10) / 10, p1, p2, textPos })
  }
  return rangos
})

// Marcas secundarias dinámicas
const marcasSecundarias = computed(() => {
  const minV = MIN_V.value
  const maxV = MAX_V.value
  const secundarias = []

  // Generar 8 marcas intermedias entre principales
  for (let i = 1; i < 4; i++) {
    for (let j = 0; j < 2; j++) {
      const v = minV + (maxV - minV) * ((i * 2 + j) / 8)
      const angulo = voltajeAAngulo(v)
      const p1 = polarToCartesian(100, 100, 84, angulo)
      const p2 = polarToCartesian(100, 100, 78, angulo)
      secundarias.push({ p1, p2 })
    }
  }
  return secundarias
})

const fases = computed(() => {
  const r = props.instantanea?.fase_r?.voltage_V ?? null
  const s = props.instantanea?.fase_s?.voltage_V ?? null
  const t = props.instantanea?.fase_t?.voltage_V ?? null
  const estaLinea = etiquetas.value === ETIQUETAS_LINEA

  const todas = [
    {
      id: 'r',
      faseKey: 'R' as FaseLetra,
      nombre: estaLinea ? 'R-S' : 'Fase R',
      etiquetaNoCromatica: estaLinea ? '[R-S / L1-L2]' : '[R / L1]',
      voltaje: r,
      formateado: formatearTension(r),
      estado: clasificarTension(r),
      angulo: voltajeAAngulo(r),
    },
    {
      id: 's',
      faseKey: 'S' as FaseLetra,
      nombre: estaLinea ? 'S-T' : 'Fase S',
      etiquetaNoCromatica: estaLinea ? '[S-T / L2-L3]' : '[S / L2]',
      voltaje: s,
      formateado: formatearTension(s),
      estado: clasificarTension(s),
      angulo: voltajeAAngulo(s),
    },
    {
      id: 't',
      faseKey: 'T' as FaseLetra,
      nombre: estaLinea ? 'T-R' : 'Fase T',
      etiquetaNoCromatica: estaLinea ? '[T-R / L3-L1]' : '[T / L3]',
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
        <h2 class="text-base sm:text-lg font-semibold text-dm-text-0">{{ tituloTension }}</h2>
        <p class="text-xs text-dm-text-muted">
          Nominal: {{ Math.round(NOMINAL_V * 10) / 10 }} V | Rango:
          {{ Math.round(umbralMinDinamico * 10) / 10 }}–{{
            Math.round(umbralMaxDinamico * 10) / 10
          }}
          V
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
        :etiqueta-no-cromatica="fase.etiquetaNoCromatica"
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
        <strong
          data-test="voltaje-promedio"
          class="font-bold text-dm-text-0 font-mono tabular-nums"
        >
          {{ formatearTension(promedioTrifasico) }}
        </strong>
      </div>
      <div v-if="!esMonofasico" class="px-2">
        <span class="text-dm-text-muted">Desbalance (VUR): </span>
        <strong
          data-test="desbalance-voltaje"
          class="font-bold font-mono tabular-nums"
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

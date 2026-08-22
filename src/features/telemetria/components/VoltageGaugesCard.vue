<script setup lang="ts">
import { computed } from 'vue'

import type { LecturaInstantanea } from '@/core/types/telemetria'
import { formatearTension } from '@/shared/utils/format'

const props = defineProps<{
  instantanea: LecturaInstantanea | null
}>()

// Escala simétrica centrada en 220 V (180 V a 260 V)
const MIN_V = 180
const MAX_V = 260
const NOMINAL_V = 220
const START_ANGLE = -120
const END_ANGLE = 120
const TOTAL_SWEEP = END_ANGLE - START_ANGLE // 240 degrees

// Umbrales de 2 niveles sincronizados con backend y normativa ENRE / IRAM
const UMBRAL_ENRE_MIN = 198.0 // Límite inferior contractual ENRE (-10%)
const UMBRAL_ENRE_MAX = 242.0 // Límite superior contractual ENRE (+10%)
const UMBRAL_CRITICO_BAJO = 190.0 // Disparo crítico de subtensión
const UMBRAL_CRITICO_ALTO = 248.0 // Disparo crítico de sobretensión

const UMBRAL_DESBALANCE_WARN = 2.0 // Límite normativo IEEE/NEMA de 2.0% VUR
const UMBRAL_DESBALANCE_CRIT = 3.0 // Límite crítico NEMA MG-1 (daño motores)

type EstadoTension = 'optimo' | 'advertencia' | 'peligro' | 'vacio'

function obtenerEstado(voltaje: number | null): EstadoTension {
  if (voltaje === null || voltaje === undefined || Number.isNaN(voltaje)) return 'vacio'
  if (voltaje >= UMBRAL_ENRE_MIN && voltaje <= UMBRAL_ENRE_MAX) return 'optimo'
  if (
    (voltaje >= UMBRAL_CRITICO_BAJO && voltaje < UMBRAL_ENRE_MIN) ||
    (voltaje > UMBRAL_ENRE_MAX && voltaje <= UMBRAL_CRITICO_ALTO)
  ) {
    return 'advertencia'
  }
  return 'peligro'
}

function voltajeAAngulo(voltaje: number | null): number {
  if (voltaje === null || voltaje === undefined || Number.isNaN(voltaje)) return START_ANGLE
  const clamped = Math.min(Math.max(voltaje, MIN_V), MAX_V)
  const ratio = (clamped - MIN_V) / (MAX_V - MIN_V)
  return START_ANGLE + ratio * TOTAL_SWEEP
}

function polarToCartesian(
  cx: number,
  cy: number,
  r: number,
  angleInDegrees: number,
): { x: number; y: number } {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0
  return {
    x: cx + r * Math.cos(angleInRadians),
    y: cy + r * Math.sin(angleInRadians),
  }
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
): string {
  const start = polarToCartesian(cx, cy, r, endAngle)
  const end = polarToCartesian(cx, cy, r, startAngle)
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1'
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
}

// Arcos con degradé y zonas normativas ENRE (180..260 V)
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

  return [
    {
      id: 'r',
      nombre: 'Fase R',
      voltaje: r,
      formateado: formatearTension(r),
      estado: obtenerEstado(r),
      angulo: voltajeAAngulo(r),
    },
    {
      id: 's',
      nombre: 'Fase S',
      voltaje: s,
      formateado: formatearTension(s),
      estado: obtenerEstado(s),
      angulo: voltajeAAngulo(s),
    },
    {
      id: 't',
      nombre: 'Fase T',
      voltaje: t,
      formateado: formatearTension(t),
      estado: obtenerEstado(t),
      angulo: voltajeAAngulo(t),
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
  // 1. Si el backend provee desbalance_tension_porcentaje calculado nativamente, usarlo
  if (
    props.instantanea?.desbalance_tension_porcentaje !== undefined &&
    props.instantanea.desbalance_tension_porcentaje !== null
  ) {
    return props.instantanea.desbalance_tension_porcentaje
  }

  // 2. Fallback de cálculo en tiempo real en la SPA
  const prom = promedioTrifasico.value
  const valores = fases.value.map((f) => f.voltaje).filter((v): v is number => v !== null)
  if (prom === null || valores.length < 3) return null

  const maxDesviacion = Math.max(...valores.map((v) => Math.abs(v - prom)))
  return (maxDesviacion / prom) * 100
})

const estadoDesbalance = computed(() => {
  const vur = desbalanceTrifasico.value
  if (vur === null) return 'normal'
  if (vur > UMBRAL_DESBALANCE_CRIT) return 'critico'
  if (vur > UMBRAL_DESBALANCE_WARN) return 'advertencia'
  return 'normal'
})

const clasesEstado = {
  optimo: 'estado-optimo text-dm-success',
  advertencia: 'estado-advertencia text-dm-warning',
  peligro: 'estado-peligro text-dm-danger',
  vacio: 'estado-vacio text-dm-text-muted',
}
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

    <!-- 3 Relojes Simétricos Estilo Google Charts Gauge con escalado fluido -->
    <div class="grid grid-cols-3 gap-2 sm:gap-4">
      <div
        v-for="fase in fases"
        :key="fase.id"
        :data-test="`gauge-${fase.id}`"
        class="flex flex-col items-center rounded-2xl border border-dm-text-0/5 bg-dm-surface-1/40 p-2.5 sm:p-3 shadow-inner"
        :class="clasesEstado[fase.estado]"
        :aria-label="`${fase.nombre}: ${fase.formateado}`"
      >
        <!-- Dial SVG simétrico con tamaño fluido y aspect-square -->
        <div class="relative aspect-square w-full max-w-[150px] sm:max-w-[170px]">
          <svg viewBox="0 0 200 200" class="h-full w-full select-none" role="img">
            <defs>
              <radialGradient :id="`bezel-${fase.id}`" cx="50%" cy="50%" r="50%">
                <stop offset="85%" stop-color="currentColor" stop-opacity="0.12" />
                <stop offset="95%" stop-color="currentColor" stop-opacity="0.28" />
                <stop offset="100%" stop-color="currentColor" stop-opacity="0.45" />
              </radialGradient>
              <linearGradient :id="`dialGrad-${fase.id}`" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="currentColor" stop-opacity="0.06" />
                <stop offset="100%" stop-color="currentColor" stop-opacity="0.02" />
              </linearGradient>

              <!-- Degradé continuo para subtensión (Rojo -> Amarillo -> Verde) -->
              <linearGradient
                :id="`grad-subtension-${fase.id}`"
                :x1="gradSubtensionCoords.x1"
                :y1="gradSubtensionCoords.y1"
                :x2="gradSubtensionCoords.x2"
                :y2="gradSubtensionCoords.y2"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stop-color="var(--color-dm-danger, #ef4444)" />
                <stop offset="55%" stop-color="var(--color-dm-danger, #ef4444)" />
                <stop offset="82%" stop-color="var(--color-dm-warning, #f59e0b)" />
                <stop offset="100%" stop-color="var(--color-dm-success, #25d366)" />
              </linearGradient>

              <!-- Degradé continuo para sobretensión (Verde -> Amarillo -> Rojo) -->
              <linearGradient
                :id="`grad-sobretension-${fase.id}`"
                :x1="gradSobretensionCoords.x1"
                :y1="gradSobretensionCoords.y1"
                :x2="gradSobretensionCoords.x2"
                :y2="gradSobretensionCoords.y2"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stop-color="var(--color-dm-success, #25d366)" />
                <stop offset="25%" stop-color="var(--color-dm-warning, #f59e0b)" />
                <stop offset="45%" stop-color="var(--color-dm-danger, #ef4444)" />
                <stop offset="100%" stop-color="var(--color-dm-danger, #ef4444)" />
              </linearGradient>
            </defs>

            <!-- Bisel exterior -->
            <circle
              cx="100"
              cy="100"
              r="94"
              :fill="`url(#bezel-${fase.id})`"
              stroke="currentColor"
              stroke-opacity="0.25"
              stroke-width="1.5"
            />
            <!-- Fondo de la esfera -->
            <circle
              cx="100"
              cy="100"
              r="86"
              :fill="`url(#dialGrad-${fase.id})`"
              class="stroke-dm-text-0/10"
              stroke-width="1"
            />

            <!-- Pista base de fondo del dial -->
            <path
              data-test="arco-fondo"
              :d="arcFondo"
              fill="none"
              stroke-width="8"
              class="stroke-dm-text-0/10"
              stroke-linecap="round"
            />

            <!-- Arcos continuos con degradé normativo ENRE -->
            <path
              data-test="arco-subtension"
              :d="arcSubtension"
              fill="none"
              stroke-width="8"
              :stroke="`url(#grad-subtension-${fase.id})`"
              stroke-linecap="butt"
            />
            <path
              data-test="arco-optimo"
              :d="arcOptimo"
              fill="none"
              stroke-width="8"
              class="stroke-dm-success"
              stroke-linecap="butt"
            />
            <path
              data-test="arco-sobretension"
              :d="arcSobretension"
              fill="none"
              stroke-width="8"
              :stroke="`url(#grad-sobretension-${fase.id})`"
              stroke-linecap="butt"
            />

            <!-- Marcas secundarias (minor ticks) -->
            <line
              v-for="(tick, idx) in marcasSecundarias"
              :key="`sec-${idx}`"
              :x1="tick.p1.x.toFixed(1)"
              :y1="tick.p1.y.toFixed(1)"
              :x2="tick.p2.x.toFixed(1)"
              :y2="tick.p2.y.toFixed(1)"
              stroke="currentColor"
              stroke-opacity="0.3"
              stroke-width="1"
            />

            <!-- Marcas principales (major ticks con números) -->
            <g v-for="(tick, idx) in marcasPrincipales" :key="`pri-${idx}`">
              <line
                :x1="tick.p1.x.toFixed(1)"
                :y1="tick.p1.y.toFixed(1)"
                :x2="tick.p2.x.toFixed(1)"
                :y2="tick.p2.y.toFixed(1)"
                stroke="currentColor"
                stroke-opacity="0.8"
                stroke-width="2"
              />
              <text
                :x="tick.textPos.x.toFixed(1)"
                :y="(tick.textPos.y + 3.5).toFixed(1)"
                text-anchor="middle"
                font-size="9"
                font-weight="600"
                class="fill-dm-text-muted select-none"
              >
                {{ tick.v }}
              </text>
            </g>

            <!-- Etiqueta de Fase dentro del dial con color normativo IRAM -->
            <text
              x="100"
              y="145"
              text-anchor="middle"
              font-size="11"
              font-weight="800"
              letter-spacing="0.05em"
              class="uppercase select-none"
              :class="{
                'fill-[#d97706]': fase.id === 'r',
                'fill-neutral-300': fase.id === 's',
                'fill-red-400': fase.id === 't',
              }"
            >
              {{ fase.nombre }}
            </text>

            <!-- Aguja pivotada animada -->
            <g
              :style="{
                transform: `rotate(${fase.angulo}deg)`,
                transformOrigin: '100px 100px',
                transition: 'transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)',
              }"
            >
              <!-- Sombra de la aguja -->
              <polygon
                points="98,103 102,103 100.8,28 99.2,28"
                fill="rgba(0,0,0,0.35)"
                transform="translate(1, 2)"
              />
              <!-- Cuerpo de la aguja -->
              <polygon points="97.8,100 102.2,100 100.6,26 99.4,26" class="fill-red-500" />
              <!-- Contrapeso -->
              <polygon points="97.8,100 102.2,100 101,114 99,114" class="fill-red-700" />
            </g>

            <!-- Tapa central metálica -->
            <circle
              cx="100"
              cy="100"
              r="7"
              class="fill-dm-surface-0 stroke-dm-text-0/30"
              stroke-width="1.5"
            />
            <circle cx="100" cy="100" r="3.5" class="fill-red-500" />
          </svg>
        </div>

        <!-- Valor digital al pie del reloj -->
        <div class="mt-1 flex flex-col items-center">
          <span
            :data-test="`voltaje-${fase.id}`"
            class="text-lg font-extrabold tracking-tight sm:text-xl text-dm-text-0"
          >
            {{ fase.formateado }}
          </span>
          <span
            class="mt-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
            :class="{
              'bg-dm-success/15 text-dm-success': fase.estado === 'optimo',
              'bg-dm-warning/15 text-dm-warning': fase.estado === 'advertencia',
              'bg-dm-danger/15 text-dm-danger': fase.estado === 'peligro',
              'bg-dm-text-muted/10 text-dm-text-muted': fase.estado === 'vacio',
            }"
          >
            {{
              fase.estado === 'optimo'
                ? 'ÓPTIMO'
                : fase.estado === 'advertencia'
                  ? 'ADVERTENCIA'
                  : fase.estado === 'peligro'
                    ? 'CRÍTICO'
                    : 'SIN DATOS'
            }}
          </span>
        </div>
      </div>
    </div>

    <!-- Consolidado Trifásico al pie: Promedio y Desbalance en grid responsivo -->
    <div
      class="mt-4 grid grid-cols-2 divide-x divide-dm-text-0/10 rounded-xl border border-dm-text-0/5 bg-dm-surface-1/30 py-2.5 text-center text-xs"
    >
      <div class="px-2">
        <span class="text-dm-text-muted">Promedio: </span>
        <strong data-test="voltaje-promedio" class="font-bold text-dm-text-0">
          {{ formatearTension(promedioTrifasico) }}
        </strong>
      </div>
      <div class="px-2">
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

<script setup lang="ts">
import { computed } from 'vue'

import type { LecturaInstantanea } from '@/core/types/telemetria'
import { formatearTension } from '@/shared/utils/format'

const props = defineProps<{
  instantanea: LecturaInstantanea | null
}>()

// Escala simétrica centrada en 220 V (±60 V: 160 V a 280 V)
const MIN_V = 160
const MAX_V = 280
const NOMINAL_V = 220
const START_ANGLE = -120
const END_ANGLE = 120
const TOTAL_SWEEP = END_ANGLE - START_ANGLE // 240 degrees

type EstadoTension = 'optimo' | 'advertencia' | 'peligro' | 'vacio'

function obtenerEstado(voltaje: number | null): EstadoTension {
  if (voltaje === null || voltaje === undefined || Number.isNaN(voltaje)) return 'vacio'
  if (voltaje >= 200 && voltaje <= 240) return 'optimo'
  if ((voltaje >= 180 && voltaje < 200) || (voltaje > 240 && voltaje <= 260)) return 'advertencia'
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

// Zonas de color perfectamente simétricas centradas en 220V:
// Izquierda: 160-180 (rojo), 180-200 (amarillo)
// Centro: 200-240 (verde óptimo)
// Derecha: 240-260 (amarillo), 260-280 (rojo)
const arcPeligroBajo = describeArc(100, 100, 78, voltajeAAngulo(160), voltajeAAngulo(180))
const arcAdvertenciaBajo = describeArc(100, 100, 78, voltajeAAngulo(180), voltajeAAngulo(200))
const arcOptimo = describeArc(100, 100, 78, voltajeAAngulo(200), voltajeAAngulo(240))
const arcAdvertenciaAlto = describeArc(100, 100, 78, voltajeAAngulo(240), voltajeAAngulo(260))
const arcPeligroAlto = describeArc(100, 100, 78, voltajeAAngulo(260), voltajeAAngulo(280))

// Marcas de escala principales simétricas (cada 20 V)
const marcasPrincipales = [160, 180, 200, 220, 240, 260, 280].map((v) => {
  const angulo = voltajeAAngulo(v)
  const p1 = polarToCartesian(100, 100, 84, angulo)
  const p2 = polarToCartesian(100, 100, 72, angulo)
  const textPos = polarToCartesian(100, 100, 60, angulo)
  return { v, p1, p2, textPos }
})

// Marcas secundarias simétricas (cada 5 V intermedias)
const marcasSecundarias = [
  165, 170, 175, 185, 190, 195, 205, 210, 215, 225, 230, 235, 245, 250, 255, 265, 270, 275,
].map((v) => {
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
</script>

<template>
  <section
    class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-5 shadow-lg backdrop-blur"
    role="region"
    aria-label="Voltajes trifásicos por fase"
  >
    <div class="mb-3 flex items-center justify-between">
      <h2 class="text-lg font-semibold text-dm-text-0">Tensión por fase</h2>
      <span class="text-xs font-medium text-dm-text-muted">Nominal: {{ NOMINAL_V }} V</span>
    </div>

    <!-- 3 Relojes Simétricos Estilo Google Charts Gauge -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div
        v-for="fase in fases"
        :key="fase.id"
        :data-test="`gauge-${fase.id}`"
        class="flex flex-col items-center rounded-2xl border border-dm-text-0/5 bg-dm-surface-1/40 p-3 shadow-inner"
        :class="clasesEstado[fase.estado]"
        :aria-label="`${fase.nombre}: ${fase.formateado}`"
      >
        <!-- Dial SVG simétrico estilo Google Gauge -->
        <div class="relative h-44 w-44">
          <svg viewBox="0 0 200 200" class="h-full w-full select-none" role="img">
            <defs>
              <!-- Bisel exterior metalizado Google Gauge -->
              <radialGradient :id="`bezel-${fase.id}`" cx="50%" cy="50%" r="50%">
                <stop offset="85%" stop-color="currentColor" stop-opacity="0.12" />
                <stop offset="95%" stop-color="currentColor" stop-opacity="0.28" />
                <stop offset="100%" stop-color="currentColor" stop-opacity="0.45" />
              </radialGradient>
              <linearGradient :id="`dialGrad-${fase.id}`" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="currentColor" stop-opacity="0.06" />
                <stop offset="100%" stop-color="currentColor" stop-opacity="0.02" />
              </linearGradient>
            </defs>

            <!-- Bisel exterior con sombra -->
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

            <!-- Franjas de color Google Gauge simétricas (160..280 V) -->
            <path
              :d="arcPeligroBajo"
              fill="none"
              stroke-width="8"
              class="stroke-dm-danger/70"
              stroke-linecap="butt"
            />
            <path
              :d="arcAdvertenciaBajo"
              fill="none"
              stroke-width="8"
              class="stroke-dm-warning/80"
              stroke-linecap="butt"
            />
            <path
              :d="arcOptimo"
              fill="none"
              stroke-width="8"
              class="stroke-dm-success"
              stroke-linecap="butt"
            />
            <path
              :d="arcAdvertenciaAlto"
              fill="none"
              stroke-width="8"
              class="stroke-dm-warning/80"
              stroke-linecap="butt"
            />
            <path
              :d="arcPeligroAlto"
              fill="none"
              stroke-width="8"
              class="stroke-dm-danger/70"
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

            <!-- Etiqueta superior dentro del dial (ej: FASE R) -->
            <text
              x="100"
              y="145"
              text-anchor="middle"
              font-size="11"
              font-weight="800"
              letter-spacing="0.05em"
              class="fill-dm-text-0 uppercase select-none"
            >
              {{ fase.nombre }}
            </text>

            <!-- Aguja pivotada con rotación animada centrada -->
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
              <!-- Cuerpo de la aguja (rojo intenso con punta afilada) -->
              <polygon points="97.8,100 102.2,100 100.6,26 99.4,26" class="fill-red-500" />
              <!-- Contrapeso de la aguja -->
              <polygon points="97.8,100 102.2,100 101,114 99,114" class="fill-red-700" />
            </g>

            <!-- Tapa / Pivote central metálico -->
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
            class="text-xl font-extrabold tracking-tight text-dm-text-0"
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
                  ? 'DESVIADO'
                  : fase.estado === 'peligro'
                    ? 'CRÍTICO'
                    : 'SIN DATOS'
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

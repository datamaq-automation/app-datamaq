<script setup lang="ts">
import type { EstadoTension } from '@/features/telemetria/dominio/calidadEnergia'

interface Punto {
  x: number
  y: number
}

interface MarcaPrincipal {
  v: number
  p1: Punto
  p2: Punto
  textPos: Punto
}

interface MarcaSecundaria {
  p1: Punto
  p2: Punto
}

interface CoordsGradiente {
  x1: string
  y1: string
  x2: string
  y2: string
}

defineProps<{
  id: string
  nombre: string
  etiquetaNoCromatica?: string
  formateado: string
  estado: EstadoTension
  angulo: number
  arcFondo: string
  arcSubtension: string
  arcOptimo: string
  arcSobretension: string
  gradSubtensionCoords: CoordsGradiente
  gradSobretensionCoords: CoordsGradiente
  marcasPrincipales: MarcaPrincipal[]
  marcasSecundarias: MarcaSecundaria[]
}>()

const clasesEstado: Record<EstadoTension, string> = {
  optimo: 'estado-optimo text-dm-success',
  advertencia: 'estado-advertencia text-dm-warning',
  peligro: 'estado-peligro text-dm-danger',
  vacio: 'estado-vacio text-dm-text-muted',
}
</script>

<template>
  <div
    :data-test="`gauge-${id}`"
    class="flex flex-col items-center rounded-2xl border border-dm-text-0/5 bg-dm-surface-1/40 p-2.5 sm:p-3 shadow-inner"
    :class="clasesEstado[estado]"
    role="group"
    :aria-label="`${nombre}: ${formateado}`"
  >
    <!-- Dial SVG simétrico con tamaño fluido y aspect-square -->
    <div class="relative aspect-square w-full max-w-37.5 sm:max-w-42.5">
      <svg viewBox="0 0 200 200" class="h-full w-full select-none" aria-hidden="true">
        <defs>
          <radialGradient :id="`bezel-${id}`" cx="50%" cy="50%" r="50%">
            <stop offset="85%" stop-color="currentColor" stop-opacity="0.12" />
            <stop offset="95%" stop-color="currentColor" stop-opacity="0.28" />
            <stop offset="100%" stop-color="currentColor" stop-opacity="0.45" />
          </radialGradient>
          <linearGradient :id="`dialGrad-${id}`" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="currentColor" stop-opacity="0.06" />
            <stop offset="100%" stop-color="currentColor" stop-opacity="0.02" />
          </linearGradient>

          <!-- Degradé continuo para subtensión (Rojo -> Amarillo -> Verde) -->
          <linearGradient
            :id="`grad-subtension-${id}`"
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
            :id="`grad-sobretension-${id}`"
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
          :fill="`url(#bezel-${id})`"
          stroke="currentColor"
          stroke-opacity="0.25"
          stroke-width="1.5"
        />
        <!-- Fondo de la esfera -->
        <circle
          cx="100"
          cy="100"
          r="86"
          :fill="`url(#dialGrad-${id})`"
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
          :stroke="`url(#grad-subtension-${id})`"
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
          :stroke="`url(#grad-sobretension-${id})`"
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
            'fill-[#d97706]': id === 'r',
            'fill-neutral-300': id === 's',
            'fill-red-400': id === 't',
          }"
        >
          {{ nombre }}
        </text>

        <!-- Aguja pivotada animada -->
        <g
          :style="{
            transform: `rotate(${angulo}deg)`,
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

    <!-- Valor digital al pie del reloj con redundancia no cromática (ISO 9241-220 / Issue #75) -->
    <div class="mt-1 flex flex-col items-center">
      <div class="flex items-center gap-1.5">
        <span
          v-if="etiquetaNoCromatica"
          :data-test="`etiqueta-no-cromatica-${id}`"
          class="rounded border px-1 py-0.5 font-mono text-[11px] font-bold tracking-tight text-dm-text-0 border-dm-border-0 bg-dm-surface-1"
        >
          {{ etiquetaNoCromatica }}
        </span>
        <span
          :data-test="`voltaje-${id}`"
          class="text-lg font-extrabold tracking-tight sm:text-xl text-dm-text-0 font-mono tabular-nums"
        >
          {{ formateado }}
        </span>
      </div>
      <span
        class="mt-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold"
        :class="{
          'bg-dm-success/15 text-dm-success': estado === 'optimo',
          'bg-dm-warning/15 text-dm-warning': estado === 'advertencia',
          'bg-dm-danger/15 text-dm-danger': estado === 'peligro',
          'bg-dm-text-muted/10 text-dm-text-muted': estado === 'vacio',
        }"
      >
        {{
          estado === 'optimo'
            ? 'ÓPTIMO'
            : estado === 'advertencia'
              ? 'ADVERTENCIA'
              : estado === 'peligro'
                ? 'CRÍTICO'
                : 'SIN DATOS'
        }}
      </span>
    </div>
  </div>
</template>

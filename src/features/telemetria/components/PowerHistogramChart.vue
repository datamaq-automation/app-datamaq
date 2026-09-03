<script setup lang="ts">
import { computed, ref } from 'vue'

import type { LecturaInstantanea } from '@/core/types/telemetria'
import { formatearPotencia } from '@/shared/utils/format'

const props = defineProps<{
  lecturas: LecturaInstantanea[]
}>()

const indiceHover = ref<number | null>(null)

const NUM_BINS = 24

interface Bin {
  binMin: number
  binMax: number
  count: number
}

const valoresPotencia = computed(() =>
  props.lecturas
    .map((l) => l.potencia_activa_total_W)
    .filter((v): v is number => v !== null && v !== undefined && Number.isFinite(v)),
)

const tieneDatos = computed(() => valoresPotencia.value.length > 0)

// Histograma de ancho de bin fijo sobre el rango [mínimo, máximo] de las lecturas válidas.
const bins = computed<Bin[]>(() => {
  const valores = valoresPotencia.value
  if (valores.length === 0) return []

  const minimo = Math.min(...valores)
  const maximo = Math.max(...valores)

  // Rango degenerado (todas las lecturas iguales, ej. dispositivo siempre en el mismo estado).
  if (maximo === minimo) {
    return [{ binMin: minimo, binMax: maximo, count: valores.length }]
  }

  const anchoBin = (maximo - minimo) / NUM_BINS
  const conteos = new Array(NUM_BINS).fill(0)
  for (const v of valores) {
    const idx = Math.min(Math.floor((v - minimo) / anchoBin), NUM_BINS - 1)
    conteos[idx]++
  }

  return conteos.map((count, i) => ({
    binMin: minimo + i * anchoBin,
    binMax: minimo + (i + 1) * anchoBin,
    count,
  }))
})

const conteoMaximo = computed(() => Math.max(...bins.value.map((b) => b.count), 0))
const totalLecturas = computed(() => valoresPotencia.value.length)

const ANCHO = 600
const ALTO = 240
const PADDING_TOP = 20
const PADDING_BOTTOM = 35
const PADDING_LEFT = 40
const PADDING_RIGHT = 20

const PLOT_WIDTH = ANCHO - PADDING_LEFT - PADDING_RIGHT
const PLOT_HEIGHT = ALTO - PADDING_TOP - PADDING_BOTTOM

// Escala logarítmica en frecuencia (log10(count+1)): evita que la campana minoritaria
// quede aplastada contra el eje cuando un estado predomina fuertemente sobre el otro.
function alturaLog(count: number): number {
  return Math.log10(count + 1)
}

const alturaLogMaxima = computed(() => Math.max(alturaLog(conteoMaximo.value), 1))

// Grilla del eje Y en ticks de conteo "redondos" (1, 10, 100, ...) hasta el máximo observado.
const nivelesY = computed(() => {
  const max = conteoMaximo.value
  if (max <= 0) return []

  const ticks: number[] = [0]
  let tick = 1
  while (tick <= max) {
    ticks.push(tick)
    tick *= 10
  }
  if (ticks[ticks.length - 1] !== max) ticks.push(max)

  return ticks.map((valor) => {
    const frac = alturaLog(valor) / alturaLogMaxima.value
    const y = PADDING_TOP + PLOT_HEIGHT - frac * PLOT_HEIGHT
    return { valor, etiqueta: String(valor), y }
  })
})

const barrasSvg = computed(() => {
  const items = bins.value
  const n = items.length
  if (n === 0) return []

  const slotWidth = PLOT_WIDTH / n
  const barWidth = Math.min(Math.max(slotWidth * 0.85, 2), 40)

  return items.map((bin, i) => {
    const frac = bin.count > 0 ? alturaLog(bin.count) / alturaLogMaxima.value : 0
    const altura = frac * PLOT_HEIGHT
    const x = PADDING_LEFT + i * slotWidth + (slotWidth - barWidth) / 2
    const y = PADDING_TOP + PLOT_HEIGHT - altura
    return {
      ...bin,
      x,
      y,
      width: barWidth,
      height: Math.max(altura, 0),
      slotX: PADDING_LEFT + i * slotWidth,
      slotWidth,
    }
  })
})

const marcasX = computed(() => {
  const items = bins.value
  const n = items.length
  const primero = items[0]
  const ultimo = items[n - 1]
  if (n === 0 || !primero || !ultimo) return []

  const dominioMin = primero.binMin
  const dominioMax = ultimo.binMax
  const cantidadMarcas = 6

  const marcas = []
  for (let i = 0; i < cantidadMarcas; i++) {
    const frac = i / (cantidadMarcas - 1)
    marcas.push({
      x: PADDING_LEFT + frac * PLOT_WIDTH,
      etiqueta: formatearPotencia(dominioMin + frac * (dominioMax - dominioMin)),
    })
  }
  return marcas
})

const binActivo = computed(() => {
  if (indiceHover.value === null || !barrasSvg.value[indiceHover.value]) return null
  return barrasSvg.value[indiceHover.value]
})

function alMoverMouse(evento: MouseEvent): void {
  const svg = (evento.currentTarget || evento.target) as SVGSVGElement | null
  if (!svg || typeof svg.getBoundingClientRect !== 'function' || barrasSvg.value.length === 0) {
    indiceHover.value = null
    return
  }

  const rect = svg.getBoundingClientRect()
  const width = rect.width > 0 ? rect.width : ANCHO
  const mouseX = ((evento.clientX - rect.left) / width) * ANCHO

  if (mouseX < PADDING_LEFT || mouseX > ANCHO - PADDING_RIGHT) {
    indiceHover.value = null
    return
  }

  const slotWidth = PLOT_WIDTH / barrasSvg.value.length
  const idx = Math.floor((mouseX - PADDING_LEFT) / slotWidth)
  indiceHover.value = Math.max(0, Math.min(idx, barrasSvg.value.length - 1))
}

function alMoverTouch(evento: TouchEvent): void {
  const touch = evento.touches[0]
  if (!touch) {
    indiceHover.value = null
    return
  }
  const svg = (evento.currentTarget || evento.target) as SVGSVGElement | null
  if (!svg || typeof svg.getBoundingClientRect !== 'function' || barrasSvg.value.length === 0) {
    indiceHover.value = null
    return
  }
  const rect = svg.getBoundingClientRect()
  const width = rect.width > 0 ? rect.width : ANCHO
  const touchX = ((touch.clientX - rect.left) / width) * ANCHO

  if (touchX < PADDING_LEFT || touchX > ANCHO - PADDING_RIGHT) {
    indiceHover.value = null
    return
  }

  const slotWidth = PLOT_WIDTH / barrasSvg.value.length
  const idx = Math.floor((touchX - PADDING_LEFT) / slotWidth)
  indiceHover.value = Math.max(0, Math.min(idx, barrasSvg.value.length - 1))
}

function alSalirMouse(): void {
  indiceHover.value = null
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <!-- Header con cantidad de lecturas analizadas -->
    <div
      v-if="tieneDatos"
      class="flex items-baseline gap-2 border-b border-dm-text-0/5 pb-2.5 px-1 text-xs"
    >
      <span class="text-dm-text-muted font-medium">Lecturas analizadas:</span>
      <span data-test="histograma-total-lecturas" class="font-bold text-dm-text-0">
        {{ totalLecturas }}
      </span>
    </div>

    <!-- Contenedor del Gráfico de Barras SVG -->
    <div class="relative h-60 w-full">
      <svg
        :viewBox="`0 0 ${ANCHO} ${ALTO}`"
        preserveAspectRatio="none"
        class="h-full w-full select-none touch-pan-y"
        role="img"
        aria-label="Histograma de distribución de potencia activa"
        @mousemove="alMoverMouse"
        @mouseleave="alSalirMouse"
        @touchstart.passive="alMoverTouch"
        @touchmove.passive="alMoverTouch"
        @touchend="alSalirMouse"
      >
        <defs>
          <linearGradient id="grad-histograma-barras" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--color-dm-primary)" stop-opacity="0.95" />
            <stop offset="100%" stop-color="var(--color-dm-primary)" stop-opacity="0.65" />
          </linearGradient>
          <linearGradient id="grad-histograma-barras-hover" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--color-dm-primary)" stop-opacity="1" />
            <stop offset="100%" stop-color="var(--color-dm-primary)" stop-opacity="0.85" />
          </linearGradient>
        </defs>

        <!-- Grilla cartesiana horizontal (escala log) y etiquetas del eje Y -->
        <g class="grilla-y">
          <g v-for="nivel in nivelesY" :key="nivel.y">
            <line
              :x1="PADDING_LEFT"
              :y1="nivel.y.toFixed(1)"
              :x2="ANCHO - PADDING_RIGHT"
              :y2="nivel.y.toFixed(1)"
              stroke="currentColor"
              class="stroke-dm-text-0/10"
              stroke-dasharray="3 3"
              stroke-width="1"
            />
            <text
              :x="PADDING_LEFT - 8"
              :y="(nivel.y + 3.5).toFixed(1)"
              text-anchor="end"
              font-size="9"
              font-weight="500"
              class="fill-dm-text-muted select-none"
            >
              {{ nivel.etiqueta }}
            </text>
          </g>
        </g>

        <!-- Eje X y marcas de potencia -->
        <g v-if="tieneDatos" class="eje-x">
          <line
            :x1="PADDING_LEFT"
            :y1="PADDING_TOP + PLOT_HEIGHT"
            :x2="ANCHO - PADDING_RIGHT"
            :y2="PADDING_TOP + PLOT_HEIGHT"
            stroke="currentColor"
            class="stroke-dm-text-0/20"
            stroke-width="1.5"
          />
          <text
            v-for="(marca, idx) in marcasX"
            :key="idx"
            :x="marca.x.toFixed(1)"
            :y="ALTO - 10"
            text-anchor="middle"
            font-size="9"
            font-weight="500"
            class="fill-dm-text-muted select-none"
          >
            {{ marca.etiqueta }}
          </text>
        </g>

        <!-- Barras del histograma -->
        <g v-if="tieneDatos" class="barras-container">
          <g v-for="(barra, idx) in barrasSvg" :key="idx">
            <!-- Zona de hover transparente de slot completo, incluye bins vacíos (el "valle") -->
            <rect
              :x="barra.slotX"
              :y="PADDING_TOP"
              :width="barra.slotWidth"
              :height="PLOT_HEIGHT"
              fill="transparent"
              class="cursor-pointer"
              @mouseenter="indiceHover = idx"
              @mouseleave="indiceHover = null"
            />

            <rect
              v-if="barra.count > 0"
              :x="barra.x"
              :y="barra.y"
              :width="barra.width"
              :height="barra.height"
              rx="2"
              ry="2"
              class="barra-histograma transition-all duration-200"
              :fill="
                indiceHover === idx
                  ? 'url(#grad-histograma-barras-hover)'
                  : 'url(#grad-histograma-barras)'
              "
              :class="{
                'filter drop-shadow-[0_0_8px_rgba(249,115,22,0.5)]': indiceHover === idx,
              }"
              @mouseenter="indiceHover = idx"
              @mouseleave="indiceHover = null"
            />
          </g>
        </g>

        <!-- Mensaje de estado sin datos -->
        <text
          v-if="!tieneDatos"
          :x="ANCHO / 2"
          :y="ALTO / 2"
          text-anchor="middle"
          class="fill-dm-text-muted text-sm font-medium select-none"
        >
          Sin datos
        </text>
      </svg>

      <!-- Tooltip interactivo flotante -->
      <div
        v-if="binActivo"
        class="tooltip-histograma pointer-events-none absolute z-20 rounded-xl border border-dm-border-0 bg-dm-surface-0/95 p-3 text-xs shadow-2xl backdrop-blur transition-transform duration-75"
        :style="{
          left: `${Math.min(Math.max((binActivo.x / ANCHO) * 100, 5), 95)}%`,
          top: '10px',
          transform: binActivo.x > ANCHO * 0.65 ? 'translateX(-105%)' : 'translateX(10px)',
        }"
      >
        <div class="mb-1 border-b border-dm-text-0/10 pb-1 font-bold text-dm-text-0">
          {{ formatearPotencia(binActivo.binMin) }} – {{ formatearPotencia(binActivo.binMax) }}
        </div>
        <div class="flex items-center justify-between gap-3 text-dm-primary font-bold">
          <span class="inline-flex items-center gap-1">
            <span class="h-2 w-2 rounded-full bg-dm-primary"></span>
            Lecturas:
          </span>
          <span>{{ binActivo.count }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

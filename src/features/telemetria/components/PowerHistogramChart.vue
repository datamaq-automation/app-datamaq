<script setup lang="ts">
import { computed, ref, toRefs } from 'vue'

import type { LecturaInstantanea } from '@/core/types/telemetria'
import { calcularBarrasPorSlot } from '@/shared/charts/escalas'
import { useLayoutAdaptable } from '@/shared/charts/useLayoutAdaptable'
import { useHoverGrafico } from '@/shared/charts/useHoverGrafico'
import EjeX from '@/shared/ui/charts/EjeX.vue'
import GradienteBarras from '@/shared/ui/charts/GradienteBarras.vue'
import GrillaEjeY from '@/shared/ui/charts/GrillaEjeY.vue'
import MensajeSinDatos from '@/shared/ui/charts/MensajeSinDatos.vue'
import TooltipGrafico from '@/shared/ui/charts/TooltipGrafico.vue'
import { formatearPotencia } from '@/shared/utils/format'

const props = defineProps<{
  lecturas: LecturaInstantanea[]
}>()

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

const areaGrafico = ref<HTMLElement | null>(null)
const layout = useLayoutAdaptable(
  {
    ancho: 600,
    alto: 240,
    paddingTop: 20,
    paddingBottom: 35,
    paddingLeft: 40,
    paddingRight: 20,
  },
  areaGrafico,
)

const {
  ancho: ANCHO,
  alto: ALTO,
  paddingTop: PADDING_TOP,
  paddingLeft: PADDING_LEFT,
  paddingRight: PADDING_RIGHT,
  plotWidth: PLOT_WIDTH,
  plotHeight: PLOT_HEIGHT,
} = toRefs(layout)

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
    const y = PADDING_TOP.value + PLOT_HEIGHT.value - frac * PLOT_HEIGHT.value
    return { valor, etiqueta: String(valor), y }
  })
})

const barrasSvg = computed(() =>
  calcularBarrasPorSlot(
    bins.value,
    layout,
    (bin) =>
      bin.count > 0 ? (alturaLog(bin.count) / alturaLogMaxima.value) * layout.plotHeight : 0,
    { anchoBarraRatio: 0.85, minBarWidth: 2, maxBarWidth: 40, minHeight: 0 },
  ),
)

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
      x: PADDING_LEFT.value + frac * PLOT_WIDTH.value,
      etiqueta: formatearPotencia(dominioMin + frac * (dominioMax - dominioMin)),
    })
  }
  return marcas
})

const { indiceHover, alMoverMouse, alMoverTouch, alSalirMouse } = useHoverGrafico(
  layout,
  (svgX) => {
    const n = barrasSvg.value.length
    if (n === 0) return null
    const slotWidth = layout.plotWidth / n
    const idx = Math.floor((svgX - layout.paddingLeft) / slotWidth)
    return Math.max(0, Math.min(idx, n - 1))
  },
)

const binActivo = computed(() => {
  if (indiceHover.value === null || !barrasSvg.value[indiceHover.value]) return null
  return barrasSvg.value[indiceHover.value]
})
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
    <div
      ref="areaGrafico"
      class="relative h-60 sm:h-72 md:h-80 lg:h-96 xl:max-w-6xl xl:mx-auto w-full"
    >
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
        <GradienteBarras
          id="grad-histograma-barras"
          id-hover="grad-histograma-barras-hover"
          color-var="var(--color-dm-primary)"
        />

        <!-- Grilla cartesiana horizontal (escala log) y etiquetas del eje Y -->
        <GrillaEjeY
          :niveles="nivelesY"
          :padding-left="PADDING_LEFT"
          :ancho-grafico="ANCHO"
          :padding-right="PADDING_RIGHT"
        />

        <!-- Eje X y marcas de potencia -->
        <EjeX
          :marcas="marcasX"
          :padding-left="PADDING_LEFT"
          :padding-right="PADDING_RIGHT"
          :ancho-grafico="ANCHO"
          :y-base="PADDING_TOP + PLOT_HEIGHT"
          :y-texto="ALTO - 10"
          :tiene-datos="tieneDatos"
        />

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
        <MensajeSinDatos :tiene-datos="tieneDatos" :ancho="ANCHO" :alto="ALTO" />
      </svg>

      <!-- Tooltip interactivo flotante -->
      <TooltipGrafico
        :visible="!!binActivo"
        clase-tooltip="tooltip-histograma"
        :estilo-posicion="{
          left: `${Math.min(Math.max(((binActivo?.x ?? 0) / ANCHO) * 100, 5), 95)}%`,
          top: '10px',
          transform: (binActivo?.x ?? 0) > ANCHO * 0.65 ? 'translateX(-105%)' : 'translateX(10px)',
        }"
      >
        <template v-if="binActivo">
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
        </template>
      </TooltipGrafico>
    </div>
  </div>
</template>

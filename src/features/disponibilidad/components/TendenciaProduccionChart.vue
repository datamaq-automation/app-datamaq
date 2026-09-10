<script setup lang="ts">
import { computed } from 'vue'
import type { PuntoProduccionHora } from '@/core/types/produccion'
import {
  marcasEquiespaciadas,
  nivelesLinealesY,
  redondearMaximoLimpio,
} from '@/shared/charts/escalas'
import { crearLayoutGrafico } from '@/shared/charts/layout'
import { useHoverGrafico } from '@/shared/charts/useHoverGrafico'
import EjeX from '@/shared/ui/charts/EjeX.vue'
import GrillaEjeY from '@/shared/ui/charts/GrillaEjeY.vue'
import MensajeSinDatos from '@/shared/ui/charts/MensajeSinDatos.vue'
import TooltipGrafico from '@/shared/ui/charts/TooltipGrafico.vue'

const props = defineProps<{
  serieHoraria: PuntoProduccionHora[]
}>()

interface SerieDef {
  clave: 'bolsas' | 'manijas' | 'impresiones'
  etiqueta: string
  color: string
}

const SERIES: SerieDef[] = [
  { clave: 'bolsas', etiqueta: 'Bolsas', color: 'var(--color-dm-primary)' },
  { clave: 'manijas', etiqueta: 'Manijas', color: 'var(--color-dm-info)' },
  { clave: 'impresiones', etiqueta: 'Impresiones', color: 'var(--color-dm-accent)' },
]

const tieneDatos = computed(() => props.serieHoraria.length > 0)

const layout = crearLayoutGrafico({
  ancho: 600,
  alto: 260,
  paddingTop: 20,
  paddingBottom: 35,
  paddingLeft: 55,
  paddingRight: 20,
})

const ANCHO = layout.ancho
const ALTO = layout.alto
const PADDING_TOP = layout.paddingTop
const PLOT_HEIGHT = layout.plotHeight

function formatearUnidades(valor: number): string {
  return new Intl.NumberFormat('es-AR').format(Math.round(valor))
}

const valorMaximo = computed(() => {
  const max = Math.max(
    ...props.serieHoraria.flatMap((p) => [p.bolsas, p.manijas, p.impresiones]),
    0,
  )
  return redondearMaximoLimpio(max, 1000)
})

const nivelesY = computed(() => nivelesLinealesY(valorMaximo.value, layout, formatearUnidades))

const marcasX = computed(() =>
  marcasEquiespaciadas(props.serieHoraria, layout, (item) => item.hora, 12, 6),
)

function coordenadaX(idx: number, n: number): number {
  const slotWidth = layout.plotWidth / Math.max(n - 1, 1)
  return n === 1 ? layout.paddingLeft + layout.plotWidth / 2 : layout.paddingLeft + idx * slotWidth
}

function coordenadaY(valor: number): number {
  return PADDING_TOP + PLOT_HEIGHT - (valor / valorMaximo.value) * PLOT_HEIGHT
}

const puntosPorSerie = computed(() => {
  const n = props.serieHoraria.length
  return SERIES.map((serie) => ({
    ...serie,
    puntos: props.serieHoraria.map((item, idx) => ({
      x: coordenadaX(idx, n),
      y: coordenadaY(item[serie.clave]),
      valor: item[serie.clave],
      hora: item.hora,
    })),
  }))
})

const polylinesPorSerie = computed(() =>
  puntosPorSerie.value.map((serie) => ({
    clave: serie.clave,
    color: serie.color,
    etiqueta: serie.etiqueta,
    puntos: serie.puntos.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
  })),
)

const { indiceHover, alMoverMouse, alMoverTouch, alSalirMouse } = useHoverGrafico(
  layout,
  (svgX) => {
    const n = props.serieHoraria.length
    if (n === 0) return null
    const slotWidth = layout.plotWidth / Math.max(n - 1, 1)
    const idx = Math.round((svgX - layout.paddingLeft) / slotWidth)
    return Math.max(0, Math.min(idx, n - 1))
  },
)

const puntoActivo = computed(() => {
  if (indiceHover.value === null) return null
  const item = props.serieHoraria[indiceHover.value]
  if (!item) return null
  return {
    ...item,
    x: coordenadaX(indiceHover.value, props.serieHoraria.length),
  }
})
</script>

<template>
  <div class="flex flex-col gap-3">
    <div class="flex flex-wrap items-center gap-4 border-b border-dm-text-0/5 px-1 pb-2.5 text-xs">
      <div v-for="serie in SERIES" :key="serie.clave" class="flex items-center gap-1.5">
        <span class="h-2 w-2 rounded-full" :style="{ backgroundColor: serie.color }" />
        <span class="font-medium text-dm-text-muted">{{ serie.etiqueta }}</span>
      </div>
    </div>

    <div class="relative h-64 w-full">
      <svg
        :viewBox="`0 0 ${ANCHO} ${ALTO}`"
        preserveAspectRatio="none"
        class="h-full w-full select-none touch-pan-y"
        role="img"
        aria-label="Gráfico de tendencia de producción por hora: bolsas, manijas e impresiones"
        @mousemove="alMoverMouse"
        @mouseleave="alSalirMouse"
        @touchstart.passive="alMoverTouch"
        @touchmove.passive="alMoverTouch"
        @touchend="alSalirMouse"
      >
        <GrillaEjeY
          :niveles="nivelesY"
          :padding-left="layout.paddingLeft"
          :ancho-grafico="ANCHO"
          :padding-right="layout.paddingRight"
        />

        <EjeX
          :marcas="marcasX"
          :padding-left="layout.paddingLeft"
          :padding-right="layout.paddingRight"
          :ancho-grafico="ANCHO"
          :y-base="PADDING_TOP + PLOT_HEIGHT"
          :y-texto="ALTO - 10"
          :tiene-datos="tieneDatos"
        />

        <g v-if="tieneDatos">
          <polyline
            v-for="serie in polylinesPorSerie"
            :key="serie.clave"
            :points="serie.puntos"
            fill="none"
            :stroke="serie.color"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          <g v-for="serie in puntosPorSerie" :key="`marcadores-${serie.clave}`">
            <circle
              v-for="(punto, idx) in serie.puntos"
              :key="idx"
              :cx="punto.x"
              :cy="punto.y"
              :r="indiceHover === idx ? 4 : 2.5"
              :fill="serie.color"
              class="transition-all duration-150"
            />
          </g>

          <line
            v-if="puntoActivo"
            :x1="puntoActivo.x"
            :x2="puntoActivo.x"
            :y1="PADDING_TOP"
            :y2="PADDING_TOP + PLOT_HEIGHT"
            stroke="currentColor"
            class="stroke-dm-text-0/15"
            stroke-width="1"
          />
        </g>

        <MensajeSinDatos :tiene-datos="tieneDatos" :ancho="ANCHO" :alto="ALTO" />
      </svg>

      <TooltipGrafico
        :visible="!!puntoActivo"
        :estilo-posicion="{
          left: `${Math.min(Math.max(((puntoActivo?.x ?? 0) / ANCHO) * 100, 5), 95)}%`,
          top: '10px',
          transform:
            (puntoActivo?.x ?? 0) > ANCHO * 0.65 ? 'translateX(-105%)' : 'translateX(10px)',
        }"
      >
        <template v-if="puntoActivo">
          <div class="mb-1 border-b border-dm-text-0/10 pb-1 font-bold text-dm-text-0">
            {{ puntoActivo.hora }}
          </div>
          <div
            v-for="serie in SERIES"
            :key="serie.clave"
            class="flex items-center justify-between gap-3 font-bold"
            :style="{ color: serie.color }"
          >
            <span class="inline-flex items-center gap-1">
              <span class="h-2 w-2 rounded-full" :style="{ backgroundColor: serie.color }" />
              {{ serie.etiqueta }}:
            </span>
            <span>{{ formatearUnidades(puntoActivo[serie.clave]) }}</span>
          </div>
        </template>
      </TooltipGrafico>
    </div>
  </div>
</template>

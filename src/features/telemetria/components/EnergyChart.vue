<script setup lang="ts">
import { computed, ref, toRefs, watch } from 'vue'

import type { EnergiaAgregada } from '@/core/types/telemetria'
import {
  calcularBarrasPorSlot,
  marcasEquiespaciadas,
  nivelesLinealesY,
  redondearMaximoLimpio,
} from '@/shared/charts/escalas'
import { useLayoutAdaptable } from '@/shared/charts/useLayoutAdaptable'
import { useHoverGrafico } from '@/shared/charts/useHoverGrafico'
import EjeX from '@/shared/ui/charts/EjeX.vue'
import GradienteBarras from '@/shared/ui/charts/GradienteBarras.vue'
import GrillaEjeY from '@/shared/ui/charts/GrillaEjeY.vue'
import MensajeSinDatos from '@/shared/ui/charts/MensajeSinDatos.vue'
import TooltipGrafico from '@/shared/ui/charts/TooltipGrafico.vue'
import { formatearEnergia } from '@/shared/utils/format'

const props = withDefaults(
  defineProps<{
    energias: EnergiaAgregada[]
    rango?: '30d' | '12m'
  }>(),
  {
    rango: '30d',
  },
)

const emit = defineEmits<{
  (e: 'cambiarRango', rango: '30d' | '12m', dias: number): void
  (e: 'update:rango', rango: '30d' | '12m'): void
}>()

const rangoActivo = ref(props.rango)

watch(
  () => props.rango,
  (nuevo) => {
    rangoActivo.value = nuevo
  },
)

function seleccionarRango(nuevoRango: '30d' | '12m'): void {
  rangoActivo.value = nuevoRango
  const dias = nuevoRango === '30d' ? 30 : 365
  emit('update:rango', nuevoRango)
  emit('cambiarRango', nuevoRango, dias)
}

interface ElementoEnergia {
  id: string | number
  etiquetaEje: string
  etiquetaTooltip: string
  valorKwh: number
  periodo: string
}

// Normalización defensiva: trazado cronológico de izquierda a derecha, sin mutar la prop.
const energiasOrdenadas = computed(() =>
  [...props.energias].sort((a, b) => a.periodo.localeCompare(b.periodo)),
)

const elementosGrafico = computed<ElementoEnergia[]>(() => {
  if (energiasOrdenadas.value.length === 0) return []

  // Omitir los periodos con energia_activa_neta_kwh === null (primer periodo sin referencia)
  const validos = energiasOrdenadas.value.filter(
    (e): e is EnergiaAgregada & { energia_activa_neta_kwh: number } =>
      e.energia_activa_neta_kwh !== null && e.energia_activa_neta_kwh !== undefined,
  )

  return validos.map((e, idx) => {
    const d = new Date(`${e.periodo}T00:00:00`)
    const fechaValida = !Number.isNaN(d.getTime())

    if (rangoActivo.value === '12m') {
      const nombreMes = fechaValida
        ? d.toLocaleDateString('es-AR', { month: 'short' })
        : `M${idx + 1}`
      const mesCompleto = fechaValida
        ? d.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
        : `Periodo #${idx + 1}`

      return {
        id: e.periodo,
        etiquetaEje: nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1).replace('.', ''),
        etiquetaTooltip: mesCompleto.charAt(0).toUpperCase() + mesCompleto.slice(1),
        valorKwh: e.energia_activa_neta_kwh,
        periodo: e.periodo,
      }
    }

    const etiquetaEje = fechaValida
      ? d.toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' })
      : `D${idx + 1}`

    // Día de la semana: comparar hábiles contra fines de semana. Se formatea aparte porque,
    // combinado con day/month, es-AR usa "20-09" en vez de "20/09".
    const etiquetaTooltip = fechaValida
      ? `${d.toLocaleDateString('es-AR', { weekday: 'short' })} ${d.toLocaleDateString('es-AR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        })}`
      : `Periodo #${idx + 1}`

    return {
      id: e.periodo,
      etiquetaEje,
      etiquetaTooltip,
      valorKwh: e.energia_activa_neta_kwh,
      periodo: e.periodo,
    }
  })
})

const tieneDatos = computed(() => elementosGrafico.value.length > 0)

const totalKwh = computed(() => {
  return elementosGrafico.value.reduce((acc, curr) => acc + curr.valorKwh, 0)
})

const promedioKwh = computed(() => {
  const n = elementosGrafico.value.length
  if (n === 0) return 0
  return totalKwh.value / n
})

const areaGrafico = ref<HTMLElement | null>(null)
const layout = useLayoutAdaptable(
  {
    ancho: 600,
    alto: 240,
    paddingTop: 20,
    paddingBottom: 35,
    paddingLeft: 78,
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
  plotHeight: PLOT_HEIGHT,
} = toRefs(layout)

const valorMaximo = computed(() => {
  const max = Math.max(...elementosGrafico.value.map((e) => e.valorKwh), 0)
  return redondearMaximoLimpio(max, 100)
})

const nivelesY = computed(() => nivelesLinealesY(valorMaximo.value, layout, formatearEnergia))

const barrasSvg = computed(() =>
  calcularBarrasPorSlot(
    elementosGrafico.value,
    layout,
    (item) => (item.valorKwh / valorMaximo.value) * layout.plotHeight,
    { anchoBarraRatio: 0.65, minBarWidth: 4, maxBarWidth: 28, minHeight: 2 },
  ),
)

const marcasX = computed(() =>
  marcasEquiespaciadas(elementosGrafico.value, layout, (item) => item.etiquetaEje, 12, 5),
)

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

const elementoActivo = computed(() => {
  if (indiceHover.value === null || !barrasSvg.value[indiceHover.value]) return null
  return barrasSvg.value[indiceHover.value]
})
</script>

<template>
  <div class="flex flex-col gap-3">
    <!-- Header con KPIs de Resumen del Período -->
    <div
      v-if="tieneDatos"
      class="flex flex-wrap items-center justify-between gap-3 border-b border-dm-text-0/5 pb-2.5 px-1 text-xs"
    >
      <div class="flex items-baseline gap-2">
        <span class="text-dm-text-muted font-medium">Consumo Total:</span>
        <span
          data-test="energia-total-periodo"
          class="text-base font-extrabold text-dm-success sm:text-lg"
        >
          {{ formatearEnergia(totalKwh) }}
        </span>
      </div>

      <div class="flex items-baseline gap-2 text-dm-text-muted">
        <span>Promedio:</span>
        <span data-test="energia-promedio-periodo" class="font-bold text-dm-text-0">
          {{ formatearEnergia(promedioKwh) }}
          <span class="text-[10px] font-normal text-dm-text-muted">
            / {{ rangoActivo === '12m' ? 'mes' : 'día' }}
          </span>
        </span>
      </div>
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
        aria-label="Gráfico interactivo de barras de energía acumulada"
        @mousemove="alMoverMouse"
        @mouseleave="alSalirMouse"
        @touchstart.passive="alMoverTouch"
        @touchmove.passive="alMoverTouch"
        @touchend="alSalirMouse"
      >
        <!-- Definición de gradiente verde energía -->
        <GradienteBarras
          id="grad-energia-barras"
          id-hover="grad-energia-barras-hover"
          color-var="var(--color-dm-success)"
        />

        <!-- Grilla cartesiana horizontal y etiquetas del eje Y -->
        <GrillaEjeY
          :niveles="nivelesY"
          :padding-left="PADDING_LEFT"
          :ancho-grafico="ANCHO"
          :padding-right="PADDING_RIGHT"
        />

        <!-- Eje X y marcas de tiempo -->
        <EjeX
          :marcas="marcasX"
          :padding-left="PADDING_LEFT"
          :padding-right="PADDING_RIGHT"
          :ancho-grafico="ANCHO"
          :y-base="PADDING_TOP + PLOT_HEIGHT"
          :y-texto="ALTO - 10"
          :tiene-datos="tieneDatos"
        />

        <!-- Barras de energía -->
        <g v-if="tieneDatos" class="barras-container">
          <g v-for="(barra, idx) in barrasSvg" :key="barra.id">
            <!-- Zona de hover transparente de slot completo para facilitar interacción -->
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

            <!-- Barra visible con bordes redondeados superiores -->
            <rect
              :x="barra.x"
              :y="barra.y"
              :width="barra.width"
              :height="barra.height"
              rx="3"
              ry="3"
              class="barra-energia transition-all duration-200"
              :fill="
                indiceHover === idx
                  ? 'url(#grad-energia-barras-hover)'
                  : 'url(#grad-energia-barras)'
              "
              :class="{
                'filter drop-shadow-[0_0_8px_rgba(37,211,102,0.5)]': indiceHover === idx,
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
        :visible="!!elementoActivo"
        clase-tooltip="tooltip-energia"
        :estilo-posicion="{
          left: `${Math.min(Math.max(((elementoActivo?.x ?? 0) / ANCHO) * 100, 5), 95)}%`,
          top: '10px',
          transform:
            (elementoActivo?.x ?? 0) > ANCHO * 0.65 ? 'translateX(-105%)' : 'translateX(10px)',
        }"
      >
        <template v-if="elementoActivo">
          <div class="mb-1 border-b border-dm-text-0/10 pb-1 font-bold text-dm-text-0">
            {{ elementoActivo.etiquetaTooltip }}
          </div>
          <div class="flex items-center justify-between gap-3 text-dm-success font-bold">
            <span class="inline-flex items-center gap-1">
              <span class="h-2 w-2 rounded-full bg-dm-success"></span>
              Consumo:
            </span>
            <span>{{ formatearEnergia(elementoActivo.valorKwh) }}</span>
          </div>
        </template>
      </TooltipGrafico>
    </div>

    <!-- Selector inferior de Rango Temporal (30 días, 12 meses) -->
    <div
      class="flex flex-wrap items-center justify-between gap-2 border-t border-dm-text-0/5 pt-2.5 px-1 text-xs"
    >
      <span class="text-[11px] font-medium text-dm-text-muted">Período de energía:</span>
      <div
        class="inline-flex items-center rounded-lg border border-dm-text-0/10 bg-dm-surface-1/60 p-0.5"
      >
        <button
          data-test="rango-energia-30d"
          type="button"
          class="rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
          :class="
            rangoActivo === '30d'
              ? 'bg-dm-success/20 text-dm-success font-bold shadow-sm'
              : 'text-dm-text-muted hover:text-dm-text-0'
          "
          @click="seleccionarRango('30d')"
        >
          <span class="sm:hidden">30d</span>
          <span class="hidden sm:inline">Últimos 30 días</span>
        </button>

        <button
          data-test="rango-energia-12m"
          type="button"
          class="rounded-md px-2.5 py-1 text-xs font-medium transition-all duration-150 ease-out active:scale-95 cursor-pointer touch-manipulation"
          :class="
            rangoActivo === '12m'
              ? 'bg-dm-success/20 text-dm-success font-bold shadow-sm'
              : 'text-dm-text-muted hover:text-dm-text-0'
          "
          @click="seleccionarRango('12m')"
        >
          <span class="sm:hidden">12m</span>
          <span class="hidden sm:inline">Últimos 12 meses</span>
        </button>
      </div>
    </div>
  </div>
</template>

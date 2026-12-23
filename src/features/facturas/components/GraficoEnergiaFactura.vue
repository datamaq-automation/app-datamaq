<script setup lang="ts">
import { computed, ref, toRefs } from 'vue'

import { serieMensualContinua } from '@/core/dominio/serieMensual'
import type { FacturaPeriodoDTO } from '@/core/types/facturas'
import {
  calcularBarrasPorSlot,
  marcasEquiespaciadas,
  nivelesLinealesY,
  redondearMaximoLimpio,
} from '@/shared/charts/escalas'
import { useLayoutAdaptable } from '@/shared/charts/useLayoutAdaptable'
import EjeX from '@/shared/ui/charts/EjeX.vue'
import GradienteBarras from '@/shared/ui/charts/GradienteBarras.vue'
import GrillaEjeY from '@/shared/ui/charts/GrillaEjeY.vue'
import MensajeSinDatos from '@/shared/ui/charts/MensajeSinDatos.vue'
import { formatearEnergia } from '@/shared/utils/format'

import MarcasSinFactura from '@/features/facturas/components/MarcasSinFactura.vue'
import SlotsSeleccionables from '@/features/facturas/components/SlotsSeleccionables.vue'

const props = defineProps<{
  facturas: FacturaPeriodoDTO[]
  seleccionado?: string | null
}>()

const emit = defineEmits<{ seleccionar: [periodo: string] }>()

// Serie mensual continua (cronológica, izquierda a derecha como EnergyChart): un mes sin factura
// conserva su slot y su etiqueta en el eje, sin barra.
const serie = computed(() => serieMensualContinua(props.facturas))

// Dos series que nunca se suman ni se apilan (D5): la facturada (documento de energía) y la
// registrada por el medidor de la distribuidora (documento de potencia). null = sin barra (un 0
// afirmaría un consumo que nadie informó); un 0 real sí se dibuja.
type Serie = 'facturada' | 'registrada'

const SERIES: { id: Serie; rotulo: string; color: string; gradiente: string }[] = [
  {
    id: 'facturada',
    rotulo: 'Facturada',
    color: 'var(--color-dm-success)',
    gradiente: 'grad-energia-factura',
  },
  {
    id: 'registrada',
    rotulo: 'Registrada (medidor distribuidora)',
    color: 'var(--color-dm-info)',
    gradiente: 'grad-energia-registrada',
  },
]

function valorSerie(dato: FacturaPeriodoDTO | null, serie: Serie): number | null {
  if (dato === null) return null
  return serie === 'facturada' ? dato.energiaFacturadaKwh : dato.energiaRegistradaTotalKwh
}

const seriesPresentes = computed(() =>
  SERIES.filter((s) => serie.value.some((slot) => valorSerie(slot.dato, s.id) !== null)),
)

const tieneDatos = computed(() => seriesPresentes.value.length > 0)
const textoSinDatos = computed(() =>
  props.facturas.length > 0 ? 'Sin factura de energía cargada' : 'Sin datos',
)
const ariaLabel = computed(() =>
  seriesPresentes.value.length > 0
    ? `Gráfico de energía por período: ${seriesPresentes.value.map((s) => s.rotulo.toLowerCase()).join(' y ')}`
    : 'Gráfico de energía por período',
)

const areaGrafico = ref<HTMLElement | null>(null)
const layout = useLayoutAdaptable(
  {
    ancho: 600,
    alto: 220,
    paddingTop: 20,
    paddingBottom: 30,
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

// Escala común: las dos series están en kWh.
const valorMaximo = computed(() => {
  const max = Math.max(
    ...serie.value.flatMap(({ dato }) => SERIES.map((s) => valorSerie(dato, s.id) ?? 0)),
    0,
  )
  return redondearMaximoLimpio(max, 100)
})

const nivelesY = computed(() =>
  nivelesLinealesY(valorMaximo.value, layout, (v) => formatearEnergia(v)),
)

const OPCIONES_BARRA = { anchoBarraRatio: 0.6, minBarWidth: 6, maxBarWidth: 40, minHeight: 0 }

// Con una sola serie en el rango, una barra centrada por slot (como antes). Con las dos, el ancho
// de la barra se parte en dos columnas fijas (facturada a la izquierda, registrada a la derecha):
// la posición las distingue además del color.
const barrasSvg = computed(() => {
  const presentes = seriesPresentes.value
  return presentes.flatMap((s, indice) =>
    calcularBarrasPorSlot(
      serie.value,
      layout,
      (item) => ((valorSerie(item.dato, s.id) ?? 0) / valorMaximo.value) * layout.plotHeight,
      OPCIONES_BARRA,
    )
      .filter((slot) => valorSerie(slot.dato, s.id) !== null)
      .map((slot) => {
        const ancho = slot.width / presentes.length
        return {
          clave: `${slot.periodo}-${s.id}`,
          serie: s.id,
          x: slot.x + indice * ancho,
          y: slot.y,
          width: presentes.length > 1 ? Math.max(ancho - 1, 1) : ancho,
          height: slot.height,
          fill: `url(#${s.gradiente})`,
        }
      }),
  )
})

const marcasSinFactura = computed(() =>
  calcularBarrasPorSlot(serie.value, layout, () => 0, OPCIONES_BARRA)
    .filter((slot) => SERIES.every((s) => valorSerie(slot.dato, s.id) === null))
    .map((slot) => ({ x: slot.slotX + slot.slotWidth / 2, periodo: slot.periodo })),
)

// Se puede abrir el detalle de cualquier mes con factura (aunque sea solo de potencia).
const slotsSeleccionables = computed(() =>
  serie.value.map((s) => ({ periodo: s.periodo, seleccionable: s.dato !== null })),
)

const marcasX = computed(() =>
  marcasEquiespaciadas(serie.value, layout, (item) => item.periodo, 12, 5),
)
</script>

<template>
  <div class="flex flex-col gap-2">
    <div v-if="tieneDatos" class="flex flex-wrap gap-3 px-1 text-[11px] text-dm-text-muted">
      <span
        v-for="s in seriesPresentes"
        :key="s.id"
        data-testid="leyenda-energia"
        class="inline-flex items-center gap-1"
      >
        <span class="h-2 w-2 rounded-sm" :style="{ background: s.color }"></span>
        {{ s.rotulo }}
      </span>
    </div>
    <div ref="areaGrafico" class="relative h-52 w-full sm:h-64">
      <svg
        :viewBox="`0 0 ${ANCHO} ${ALTO}`"
        preserveAspectRatio="none"
        class="h-full w-full select-none"
        role="img"
        :aria-label="ariaLabel"
      >
        <GradienteBarras id="grad-energia-factura" color-var="var(--color-dm-success)" />
        <GradienteBarras id="grad-energia-registrada" color-var="var(--color-dm-info)" />
        <GrillaEjeY
          :niveles="nivelesY"
          :padding-left="PADDING_LEFT"
          :ancho-grafico="ANCHO"
          :padding-right="PADDING_RIGHT"
        />
        <EjeX
          :marcas="marcasX"
          :padding-left="PADDING_LEFT"
          :padding-right="PADDING_RIGHT"
          :ancho-grafico="ANCHO"
          :y-base="PADDING_TOP + PLOT_HEIGHT"
          :y-texto="ALTO - 8"
          :tiene-datos="tieneDatos"
        />
        <g v-if="tieneDatos">
          <rect
            v-for="barra in barrasSvg"
            :key="barra.clave"
            :data-serie="barra.serie"
            :x="barra.x"
            :y="barra.y"
            :width="barra.width"
            :height="barra.height"
            rx="2"
            ry="2"
            :fill="barra.fill"
          />
          <MarcasSinFactura
            :marcas="marcasSinFactura"
            :y-base="PADDING_TOP + PLOT_HEIGHT"
            tipo="energía"
          />
        </g>
        <MensajeSinDatos
          :tiene-datos="tieneDatos"
          :ancho="ANCHO"
          :alto="ALTO"
          :texto="textoSinDatos"
        />
      </svg>
      <SlotsSeleccionables
        v-if="tieneDatos"
        :periodos="slotsSeleccionables"
        :seleccionado="seleccionado ?? null"
        :padding-left="PADDING_LEFT"
        :padding-right="PADDING_RIGHT"
        :ancho="ANCHO"
        @seleccionar="emit('seleccionar', $event)"
      />
    </div>
  </div>
</template>

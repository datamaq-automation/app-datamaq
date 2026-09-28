<script setup lang="ts">
import { computed } from 'vue'

import { serieMensualContinua } from '@/core/dominio/serieMensual'
import type { FacturaPeriodoDTO } from '@/core/types/facturas'
import {
  calcularBarrasPorSlot,
  marcasEquiespaciadas,
  nivelesLinealesY,
  redondearMaximoLimpio,
} from '@/shared/charts/escalas'
import { crearLayoutGrafico } from '@/shared/charts/layout'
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

// null = no hay documento de energía de ese período: no se dibuja barra (un 0 afirmaría un consumo
// que nadie facturó). Un 0 real sí se dibuja.
const tieneDatos = computed(() => serie.value.some(tieneEnergia))
const textoSinDatos = computed(() =>
  props.facturas.length > 0 ? 'Sin factura de energía cargada' : 'Sin datos',
)

const layout = crearLayoutGrafico({
  ancho: 600,
  alto: 220,
  paddingTop: 20,
  paddingBottom: 30,
  paddingLeft: 55,
  paddingRight: 20,
})

const ANCHO = layout.ancho
const ALTO = layout.alto
const PADDING_TOP = layout.paddingTop
const PADDING_LEFT = layout.paddingLeft
const PADDING_RIGHT = layout.paddingRight
const PLOT_HEIGHT = layout.plotHeight

const valorMaximo = computed(() => {
  const max = Math.max(...serie.value.map((s) => s.dato?.energiaFacturadaKwh ?? 0), 0)
  return redondearMaximoLimpio(max, 100)
})

const nivelesY = computed(() =>
  nivelesLinealesY(valorMaximo.value, layout, (v) => formatearEnergia(v)),
)

const barrasPorSlot = computed(() =>
  calcularBarrasPorSlot(
    serie.value,
    layout,
    (item) => ((item.dato?.energiaFacturadaKwh ?? 0) / valorMaximo.value) * layout.plotHeight,
    { anchoBarraRatio: 0.6, minBarWidth: 6, maxBarWidth: 40, minHeight: 2 },
  ),
)

function tieneEnergia(slot: { dato: FacturaPeriodoDTO | null }): boolean {
  return slot.dato !== null && slot.dato.energiaFacturadaKwh !== null
}

const barrasSvg = computed(() => barrasPorSlot.value.filter(tieneEnergia))

const marcasSinFactura = computed(() =>
  barrasPorSlot.value
    .filter((slot) => !tieneEnergia(slot))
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
  <div class="relative h-52 w-full sm:h-64">
    <svg
      :viewBox="`0 0 ${ANCHO} ${ALTO}`"
      preserveAspectRatio="none"
      class="h-full w-full select-none"
      role="img"
      aria-label="Gráfico de energía facturada por período"
    >
      <GradienteBarras id="grad-energia-factura" color-var="var(--color-dm-success)" />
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
          :key="barra.periodo"
          :x="barra.x"
          :y="barra.y"
          :width="barra.width"
          :height="barra.height"
          rx="2"
          ry="2"
          fill="url(#grad-energia-factura)"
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
</template>

<script setup lang="ts">
import { computed, ref, toRefs } from 'vue'

import { serieMensualContinua } from '@/core/dominio/serieMensual'
import type { FacturaPeriodoDTO } from '@/core/types/facturas'
import {
  marcasEquiespaciadas,
  nivelesLinealesY,
  redondearMaximoLimpio,
} from '@/shared/charts/escalas'
import { useLayoutAdaptable } from '@/shared/charts/useLayoutAdaptable'
import EjeX from '@/shared/ui/charts/EjeX.vue'
import GrillaEjeY from '@/shared/ui/charts/GrillaEjeY.vue'
import MensajeSinDatos from '@/shared/ui/charts/MensajeSinDatos.vue'

import MarcasSinFactura from '@/features/facturas/components/MarcasSinFactura.vue'
import SlotsSeleccionables from '@/features/facturas/components/SlotsSeleccionables.vue'

// La tarifa de media tensión discrimina potencia Punta / Fuera de Punta (dos franjas horarias
// distintas): un solo gráfico con 3 series ya no alcanza, se instancia una vez por franja.
const props = defineProps<{
  facturas: FacturaPeriodoDTO[]
  franja: 'punta' | 'fueraPunta'
  seleccionado?: string | null
}>()

const emit = defineEmits<{ seleccionar: [periodo: string] }>()

function formatearKw(valor: number): string {
  return `${valor.toFixed(0)} kW`
}

// Serie mensual continua: un mes sin factura conserva su slot y su etiqueta en el eje, sin barras.
const serie = computed(() => serieMensualContinua(props.facturas))
const tieneDatos = computed(() => serie.value.length > 0)

// Sin documento de potencia en el período (mes faltante o solo factura de energía): sin barras y
// rotulado s/f, nunca barras en 0.
function facturaConPotencia(dato: FacturaPeriodoDTO | null): dato is FacturaPeriodoDTO {
  return dato !== null && dato.proveedorPotencia !== null
}

// null = todavía no se cargó el documento de potencia de este período: 0 en el gráfico (sin
// barra), nunca se inventa un valor.
function valores(factura: FacturaPeriodoDTO): {
  adquirida: number
  contratada: number
  excedida: number
} {
  return props.franja === 'punta'
    ? {
        adquirida: factura.potenciaAdquiridaPuntaKw ?? 0,
        contratada: factura.potenciaContratadaPuntaKw ?? 0,
        excedida: factura.potenciaExcedidaPuntaKw ?? 0,
      }
    : {
        adquirida: factura.potenciaAdquiridaFueraPuntaKw ?? 0,
        contratada: factura.potenciaContratadaFueraPuntaKw ?? 0,
        excedida: factura.potenciaExcedidaFueraPuntaKw ?? 0,
      }
}

const areaGrafico = ref<HTMLElement | null>(null)
const layout = useLayoutAdaptable(
  {
    ancho: 600,
    alto: 220,
    paddingTop: 20,
    paddingBottom: 30,
    paddingLeft: 64,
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
  const max = Math.max(
    ...serie.value.flatMap(({ dato }) => {
      if (!facturaConPotencia(dato)) return []
      const v = valores(dato)
      return [v.adquirida, v.contratada, v.excedida]
    }),
    0,
  )
  return redondearMaximoLimpio(max, 10)
})

const nivelesY = computed(() => nivelesLinealesY(valorMaximo.value, layout, formatearKw))

// Se puede abrir el detalle de cualquier mes con factura (aunque sea solo de energía).
const slotsSeleccionables = computed(() =>
  serie.value.map((s) => ({ periodo: s.periodo, seleccionable: s.dato !== null })),
)

const marcasX = computed(() =>
  marcasEquiespaciadas(serie.value, layout, (item) => item.periodo, 12, 5),
)

interface SubBarra {
  x: number
  y: number
  width: number
  height: number
  color: string
}

interface GrupoBarras {
  id: string
  barras: SubBarra[]
}

// Tres sub-barras (adquirida/contratada/excedida) por slot de período: calcularBarrasPorSlot solo
// posiciona una barra por slot, así que el slot se subdivide en 3 columnas manualmente.
const gruposBarras = computed<GrupoBarras[]>(() => {
  const n = serie.value.length
  if (n === 0) return []

  const slotWidth = layout.plotWidth / n
  const gapRatio = 0.15
  const anchoGrupo = slotWidth * (1 - gapRatio)
  const anchoSubBarra = anchoGrupo / 3

  const colores = {
    adquirida: 'var(--color-dm-primary)',
    contratada: 'var(--color-dm-text-muted)',
    excedida: 'var(--color-dm-danger)',
  }

  return serie.value.flatMap(({ dato: factura }, i) => {
    if (!facturaConPotencia(factura)) return []
    const slotX = layout.paddingLeft + i * slotWidth + (slotWidth - anchoGrupo) / 2
    const v = valores(factura)

    function subBarra(valor: number, indiceEnGrupo: number, color: string): SubBarra {
      const altura = (valor / valorMaximo.value) * layout.plotHeight
      return {
        x: slotX + indiceEnGrupo * anchoSubBarra,
        y: layout.paddingTop + layout.plotHeight - altura,
        width: Math.max(anchoSubBarra - 1, 1),
        height: Math.max(altura, 1),
        color,
      }
    }

    return [
      {
        id: factura.id,
        barras: [
          subBarra(v.adquirida, 0, colores.adquirida),
          subBarra(v.contratada, 1, colores.contratada),
          subBarra(v.excedida, 2, colores.excedida),
        ],
      },
    ]
  })
})

const marcasSinFactura = computed(() => {
  const slotWidth = layout.plotWidth / Math.max(serie.value.length, 1)
  return serie.value.flatMap(({ periodo, dato }, i) =>
    facturaConPotencia(dato)
      ? []
      : [{ x: layout.paddingLeft + i * slotWidth + slotWidth / 2, periodo }],
  )
})
</script>

<template>
  <div class="flex flex-col gap-2">
    <div class="flex flex-wrap gap-3 px-1 text-[11px] text-dm-text-muted">
      <span class="inline-flex items-center gap-1">
        <span class="h-2 w-2 rounded-sm" style="background: var(--color-dm-primary)"></span>
        Adquirida
      </span>
      <span class="inline-flex items-center gap-1">
        <span class="h-2 w-2 rounded-sm" style="background: var(--color-dm-text-muted)"></span>
        Contratada
      </span>
      <span class="inline-flex items-center gap-1">
        <span class="h-2 w-2 rounded-sm" style="background: var(--color-dm-danger)"></span>
        Excedida
      </span>
    </div>
    <div ref="areaGrafico" class="relative h-52 w-full sm:h-64">
      <svg
        :viewBox="`0 0 ${ANCHO} ${ALTO}`"
        preserveAspectRatio="none"
        class="h-full w-full select-none"
        role="img"
        :aria-label="`Gráfico de potencia adquirida, contratada y excedida (${franja === 'punta' ? 'Punta' : 'Fuera de Punta'}) por período`"
      >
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
          <g v-for="grupo in gruposBarras" :key="grupo.id">
            <rect
              v-for="(barra, idx) in grupo.barras"
              :key="idx"
              :x="barra.x"
              :y="barra.y"
              :width="barra.width"
              :height="barra.height"
              :fill="barra.color"
            />
          </g>
          <MarcasSinFactura
            :marcas="marcasSinFactura"
            :y-base="PADDING_TOP + PLOT_HEIGHT"
            tipo="potencia"
          />
        </g>
        <MensajeSinDatos :tiene-datos="tieneDatos" :ancho="ANCHO" :alto="ALTO" />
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

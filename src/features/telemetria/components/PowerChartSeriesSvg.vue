<script setup lang="ts">
import { computed } from 'vue'

import SerieLineaPotencia from '@/features/telemetria/components/SerieLineaPotencia.vue'
import { construirPuntosSeriePotencia } from '@/features/telemetria/dominio/powerChartCalculos'
import type { LecturaConOrigen } from '@/features/telemetria/stores/telemetria'
import type { crearLayoutGrafico } from '@/shared/charts/layout'

const props = defineProps<{
  lecturasVisibles: LecturaConOrigen[]
  indiceInicioVivo: number
  hayTramoVivo: boolean
  verTotal: boolean
  verFaseR: boolean
  verFaseS: boolean
  verFaseT: boolean
  escalarX: (ms: number) => number
  calcularY: (valor: number | null) => number
  valorMaximo: number
  layout: ReturnType<typeof crearLayoutGrafico>
  ultimaLectura: LecturaConOrigen | null
  posicionVivoX: number
}>()

function generarPuntosSerie(extractor: (l: LecturaConOrigen) => number | null): string {
  return construirPuntosSeriePotencia(
    props.lecturasVisibles,
    extractor,
    props.escalarX,
    props.valorMaximo,
    props.layout,
  )
}

function generarPuntosSerieVivo(extractor: (l: LecturaConOrigen) => number | null): string {
  const idx = props.indiceInicioVivo
  if (idx === -1) return ''
  const inicio = Math.max(idx - 1, 0)
  return construirPuntosSeriePotencia(
    props.lecturasVisibles.slice(inicio),
    extractor,
    props.escalarX,
    props.valorMaximo,
    props.layout,
  )
}

const puntosTotal = computed(() => generarPuntosSerie((l) => l.potencia_activa_total_W))
const puntosR = computed(() => generarPuntosSerie((l) => l.fase_r.net_active_power_W))
const puntosS = computed(() => generarPuntosSerie((l) => l.fase_s.net_active_power_W))
const puntosT = computed(() => generarPuntosSerie((l) => l.fase_t.net_active_power_W))

const puntosTotalVivo = computed(() => generarPuntosSerieVivo((l) => l.potencia_activa_total_W))
const puntosRVivo = computed(() => generarPuntosSerieVivo((l) => l.fase_r.net_active_power_W))
const puntosSVivo = computed(() => generarPuntosSerieVivo((l) => l.fase_s.net_active_power_W))
const puntosTVivo = computed(() => generarPuntosSerieVivo((l) => l.fase_t.net_active_power_W))
</script>

<template>
  <g>
    <!-- Líneas de series multilínea estilo Google Charts con colores IRAM dinámicos -->
    <g>
      <SerieLineaPotencia
        v-if="verFaseR"
        :puntos="puntosR"
        color-var="var(--color-dm-fase-r)"
        :grosor="2.5"
        clase="transition-all duration-300 opacity-90"
      />
      <SerieLineaPotencia
        v-if="verFaseS"
        :puntos="puntosS"
        color-var="var(--color-dm-fase-s)"
        :grosor="2.5"
        clase="transition-all duration-300 opacity-90"
      />
      <SerieLineaPotencia
        v-if="verFaseT"
        :puntos="puntosT"
        color-var="var(--color-dm-fase-t)"
        :grosor="2.5"
        clase="transition-all duration-300 opacity-90"
      />
      <SerieLineaPotencia
        v-if="verTotal"
        :puntos="puntosTotal"
        :grosor="3"
        clase="stroke-dm-primary transition-all duration-300 shadow-sm"
      />
    </g>

    <!-- Overlay del tramo "en vivo" (alimentado por WebSocket) -->
    <g v-if="hayTramoVivo" data-test="tramo-vivo">
      <SerieLineaPotencia
        v-if="verFaseR"
        :puntos="puntosRVivo"
        color-var="var(--color-dm-fase-r)"
        :grosor="2.5"
        dasharray="4 3"
      />
      <SerieLineaPotencia
        v-if="verFaseS"
        :puntos="puntosSVivo"
        color-var="var(--color-dm-fase-s)"
        :grosor="2.5"
        dasharray="4 3"
      />
      <SerieLineaPotencia
        v-if="verFaseT"
        :puntos="puntosTVivo"
        color-var="var(--color-dm-fase-t)"
        :grosor="2.5"
        dasharray="4 3"
      />
      <SerieLineaPotencia
        v-if="verTotal"
        :puntos="puntosTotalVivo"
        :grosor="3"
        dasharray="4 3"
        clase="stroke-dm-primary"
      />

      <!-- Punto pulsante en el extremo más reciente -->
      <circle
        v-if="verTotal && ultimaLectura"
        :cx="posicionVivoX"
        :cy="calcularY(ultimaLectura.potencia_activa_total_W)"
        r="7"
        class="fill-dm-primary opacity-60 animate-ping"
      />
      <circle
        v-if="verTotal && ultimaLectura"
        :cx="posicionVivoX"
        :cy="calcularY(ultimaLectura.potencia_activa_total_W)"
        r="4"
        class="fill-dm-primary stroke-dm-bg-0"
        stroke-width="1.5"
      />
    </g>
  </g>
</template>

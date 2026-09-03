<script setup lang="ts">
import { computed } from 'vue'
import type { TelemetriaLatest } from '@/core/types/telemetria'
import type {
  AlimentadorUnifilar,
  ModoVisualizacionUnifilar,
} from '@/features/unifilar/types/unifilar'
import { UMBRAL_FP_OPTIMO } from '@/shared/electrotecnia/umbrales'
import SimboloInterruptor from '@/features/unifilar/components/SimboloInterruptor.vue'
import {
  haySobrecarga,
  obtenerFactorPotenciaAlimentador,
  obtenerPotenciaActivaAlimentador,
  obtenerPotenciaReactivaAlimentador,
  promedioCorrienteFases,
} from '@/features/unifilar/dominio/alimentador'
import {
  formatearAmperaje,
  formatearFactorPotencia,
  formatearPotencia,
} from '@/shared/utils/format'

const props = withDefaults(
  defineProps<{
    x: number
    y: number
    alimentador: AlimentadorUnifilar
    modo: ModoVisualizacionUnifilar
    telemetria?: TelemetriaLatest | null
    activo?: boolean
  }>(),
  {
    telemetria: null,
    activo: false,
  },
)

const emit = defineEmits<{
  (e: 'click'): void
}>()

const tieneTelemetria = computed(() => !!props.telemetria?.instantanea)
const estaDesconectado = computed(() => props.alimentador.estado_interruptor === 'abierto')

const potenciaActivaW = computed(() =>
  obtenerPotenciaActivaAlimentador(
    estaDesconectado.value,
    props.telemetria?.instantanea?.potencia_activa_total_W,
  ),
)
const potenciaReactivaVAR = computed(() =>
  obtenerPotenciaReactivaAlimentador(
    estaDesconectado.value,
    props.telemetria?.instantanea?.potencia_reactiva_total_VAR,
  ),
)
const factorPotencia = computed(() =>
  obtenerFactorPotenciaAlimentador(
    estaDesconectado.value,
    props.telemetria?.instantanea?.factor_potencia_total,
  ),
)
const corrientePromedioA = computed(() => {
  if (estaDesconectado.value) return 0
  const inst = props.telemetria?.instantanea
  if (!inst) return null
  return promedioCorrienteFases([
    inst.fase_r.current_A,
    inst.fase_s.current_A,
    inst.fase_t.current_A,
  ])
})

const esSobrecarga = computed(() =>
  haySobrecarga(corrientePromedioA.value, props.alimentador.calibre_in_A, estaDesconectado.value),
)
</script>

<template>
  <g
    :transform="`translate(${x}, ${y})`"
    class="cursor-pointer transition-transform hover:scale-105"
    @click="emit('click')"
  >
    <!-- Marco de Selección / Hover -->
    <rect
      x="-75"
      y="-25"
      width="150"
      height="230"
      rx="8"
      class="fill-dm-surface-0/70 stroke-dm-text-0/10 transition-all hover:stroke-dm-primary/40 hover:fill-dm-surface-1/40"
      :class="{ 'stroke-dm-primary stroke-2 fill-dm-primary/10': activo }"
    />

    <!-- Badge Alerta de Sobrecarga Térmica (IEC 60947) -->
    <g v-if="esSobrecarga" transform="translate(55, -15)" data-test="badge-sobrecarga">
      <rect x="-10" y="-8" width="20" height="16" rx="4" class="fill-red-500 stroke-red-200" />
      <text
        x="0"
        y="4"
        text-anchor="middle"
        font-size="10"
        font-weight="bold"
        class="fill-white font-mono select-none"
      >
        !
      </text>
      <title>
        Sobrecarga: {{ corrientePromedioA?.toFixed(1) }}A > {{ alimentador.calibre_in_A }}A
      </title>
    </g>

    <!-- Derivación desde Barra Superior -->
    <line x1="0" y1="-25" x2="0" y2="0" stroke="#0284c7" stroke-width="2.5" />
    <circle cx="0" cy="-25" r="3.5" fill="#0284c7" />

    <!-- Interruptor Automático de Alimentador (MCCB) -->
    <SimboloInterruptor
      :x="0"
      :y="25"
      :estado="alimentador.estado_interruptor"
      :tag="alimentador.tag"
      :in-a="alimentador.calibre_in_A"
      :activo="activo"
    />

    <!-- Símbolo de Transformador de Corriente (TC / CT - IEC 60617) -->
    <g transform="translate(0, 62)">
      <line x1="0" y1="-12" x2="0" y2="12" stroke="#0284c7" stroke-width="2.5" />
      <!-- Círculo que rodea la fase para medición -->
      <circle cx="0" cy="0" r="7" fill="none" stroke="#eab308" stroke-width="2" />
      <!-- Línea de señal hacia analizador -->
      <line
        x1="7"
        y1="0"
        x2="16"
        y2="0"
        stroke="#eab308"
        stroke-width="1.5"
        stroke-dasharray="2 1"
      />
      <text
        x="20"
        y="3"
        font-size="8.5"
        font-weight="bold"
        class="fill-yellow-500 font-mono select-none"
      >
        {{ alimentador.ratio_tc }}
      </text>
    </g>

    <!-- Conductor / Canalización -->
    <line x1="0" y1="74" x2="0" y2="95" stroke="#0284c7" stroke-width="2.5" />

    <!-- Bloque Receptor / Tablero Seccional de Destino -->
    <g transform="translate(0, 115)">
      <rect
        x="-65"
        y="-18"
        width="130"
        height="36"
        rx="6"
        class="fill-dm-surface-1/90 stroke-dm-text-0/20 transition-colors"
      />
      <text
        x="0"
        y="-3"
        text-anchor="middle"
        font-size="10"
        font-weight="bold"
        class="fill-dm-text-0 font-mono select-none"
      >
        {{ alimentador.nombre.split(' ')[0] }}
      </text>
      <text
        x="0"
        y="10"
        text-anchor="middle"
        font-size="8.5"
        class="fill-dm-text-muted select-none truncate"
      >
        {{ alimentador.destino }}
      </text>
    </g>

    <!-- Panel de Telemetría Dinámica / Datos Técnicos Según Modo -->
    <g transform="translate(0, 155)">
      <!-- Marco del Badge -->
      <rect
        x="-70"
        y="-15"
        width="140"
        height="42"
        rx="5"
        class="fill-dm-surface-2/90 stroke-dm-text-0/10"
        :class="{
          'stroke-dm-primary/50': tieneTelemetria && !estaDesconectado,
          'stroke-red-500/80 fill-red-950/20': esSobrecarga,
          'stroke-amber-500/40': estaDesconectado,
        }"
      />

      <!-- Modo 1: Potencia (kW, kVAr, Corriente) -->
      <template v-if="modo === 'potencia'">
        <template v-if="estaDesconectado">
          <text
            x="0"
            y="-1"
            text-anchor="middle"
            font-size="9.5"
            font-weight="bold"
            class="fill-amber-400 font-mono select-none"
          >
            Circuito Abierto
          </text>
          <text
            x="0"
            y="12"
            text-anchor="middle"
            font-size="8.5"
            class="fill-dm-text-muted font-mono select-none"
          >
            0.0 W · 0.0 A
          </text>
        </template>
        <template v-else-if="tieneTelemetria">
          <text
            x="0"
            y="-1"
            text-anchor="middle"
            font-size="10.5"
            font-weight="bold"
            class="fill-emerald-400 font-mono select-none"
            :class="{ 'fill-red-400': esSobrecarga }"
          >
            {{ potenciaActivaW !== null ? formatearPotencia(potenciaActivaW) : '--' }}
          </text>
          <text
            x="0"
            y="12"
            text-anchor="middle"
            font-size="8.5"
            class="fill-dm-text-muted font-mono select-none"
          >
            {{ corrientePromedioA !== null ? formatearAmperaje(corrientePromedioA) : '--' }} ·
            {{
              potenciaReactivaVAR !== null
                ? `${(potenciaReactivaVAR / 1000).toFixed(1)} kVAR`
                : '--'
            }}
          </text>
        </template>
        <template v-else>
          <text
            x="0"
            y="0"
            text-anchor="middle"
            font-size="9"
            class="fill-dm-text-muted select-none"
          >
            Alimentador Disponible
          </text>
          <text
            x="0"
            y="12"
            text-anchor="middle"
            font-size="8"
            class="fill-dm-text-muted/60 font-mono select-none"
          >
            Cap: {{ alimentador.calibre_in_A }}A
          </text>
        </template>
      </template>

      <!-- Modo 2: Calidad & Armónicos (FP, THD) -->
      <template v-else-if="modo === 'calidad'">
        <template v-if="estaDesconectado">
          <text
            x="0"
            y="0"
            text-anchor="middle"
            font-size="9.5"
            font-weight="bold"
            class="fill-amber-400 font-mono select-none"
          >
            Circuito Abierto
          </text>
          <text
            x="0"
            y="12"
            text-anchor="middle"
            font-size="8"
            class="fill-dm-text-muted select-none"
          >
            Seccionado en Corte
          </text>
        </template>
        <template v-else-if="tieneTelemetria">
          <text
            x="0"
            y="-1"
            text-anchor="middle"
            font-size="10.5"
            font-weight="bold"
            class="font-mono select-none"
            :class="
              factorPotencia === null
                ? 'fill-dm-text-muted'
                : factorPotencia < UMBRAL_FP_OPTIMO
                  ? 'fill-amber-400'
                  : 'fill-emerald-400'
            "
          >
            FP: {{ factorPotencia !== null ? formatearFactorPotencia(factorPotencia) : '--' }}
          </text>
          <text
            x="0"
            y="12"
            text-anchor="middle"
            font-size="8.5"
            class="fill-dm-text-muted font-mono select-none"
          >
            THD-V: &lt;5% (Norma IEEE)
          </text>
        </template>
        <template v-else>
          <text
            x="0"
            y="5"
            text-anchor="middle"
            font-size="9"
            class="fill-dm-text-muted select-none"
          >
            Sin Analizador Enlazado
          </text>
        </template>
      </template>

      <!-- Modo 3: Esquemático Puro (Cables, Longitud, Icu) -->
      <template v-else>
        <text
          x="0"
          y="-2"
          text-anchor="middle"
          font-size="8.5"
          font-weight="bold"
          class="fill-sky-400 font-mono select-none"
        >
          {{
            alimentador.cable.length > 20
              ? alimentador.cable.slice(0, 18) + '...'
              : alimentador.cable
          }}
        </text>
        <text
          x="0"
          y="11"
          text-anchor="middle"
          font-size="8"
          class="fill-dm-text-muted font-mono select-none"
        >
          Icu: {{ alimentador.poder_corte_icu_kA }}kA · {{ alimentador.longitud_estimada_m }}m
        </text>
      </template>
    </g>

    <title>{{ alimentador.tag }}: {{ alimentador.nombre }} ({{ alimentador.cable }})</title>
  </g>
</template>

<script setup lang="ts">
import type {
  AlimentadorUnifilar,
  ModoVisualizacionUnifilar,
} from '@/features/unifilar/types/unifilar'
import { UMBRAL_FP_OPTIMO } from '@/shared/electrotecnia/umbrales'
import {
  formatearAmperaje,
  formatearFactorPotencia,
  formatearPotencia,
} from '@/shared/utils/format'

defineProps<{
  modo: ModoVisualizacionUnifilar
  alimentador: AlimentadorUnifilar
  estaDesconectado: boolean
  tieneTelemetria: boolean
  esSobrecarga: boolean
  potenciaActivaW: number | null
  potenciaReactivaVar: number | null
  corrientePromedioA: number | null
  factorPotencia: number | null
}>()
</script>

<template>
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
            potenciaReactivaVar !== null ? `${(potenciaReactivaVar / 1000).toFixed(1)} kVAR` : '--'
          }}
        </text>
      </template>
      <template v-else>
        <text x="0" y="0" text-anchor="middle" font-size="9" class="fill-dm-text-muted select-none">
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
        <text x="0" y="5" text-anchor="middle" font-size="9" class="fill-dm-text-muted select-none">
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
          alimentador.cable.length > 20 ? alimentador.cable.slice(0, 18) + '...' : alimentador.cable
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
</template>

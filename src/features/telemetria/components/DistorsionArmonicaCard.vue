<script setup lang="ts">
import { computed } from 'vue'
import type { LecturaInstantanea } from '@/core/types/telemetria'
import {
  clasificarThdTension,
  presentarThdI,
  type EstadoThd,
  type PresentacionThdI,
} from '@/features/telemetria/dominio/calidadEnergia'
import { UMBRAL_THD_V_MAX_PCT } from '@/features/telemetria/dominio/umbrales'
import BaseCard from '@/shared/ui/BaseCard.vue'

const props = withDefaults(
  defineProps<{
    instantanea: LecturaInstantanea | null
    fasesConTi?: string
  }>(),
  {
    fasesConTi: 'R,S,T',
  },
)

type LetraFase = 'r' | 's' | 't'

const ETIQUETA_ESTADO: Record<EstadoThd, string> = {
  optimo: 'Dentro del límite',
  critico: `Supera ${UMBRAL_THD_V_MAX_PCT} %`,
  vacio: 'Sin dato',
}

const formatear = (valor: number): string => valor.toFixed(1)

interface FilaThd {
  letra: LetraFase
  titulo: string
  thdV: number | null
  estadoV: EstadoThd
  thdI: PresentacionThdI
}

const filas = computed<FilaThd[]>(() => {
  const habilitadas = props.fasesConTi.split(',').map((f) => f.trim().toLowerCase())
  const letras: LetraFase[] = ['r', 's', 't']
  return letras
    .filter((letra) => habilitadas.includes(letra))
    .map((letra) => {
      const medicion = props.instantanea?.[`fase_${letra}`]
      const thdV = medicion?.thd_v_pct ?? null
      return {
        letra,
        titulo: `Fase ${letra.toUpperCase()}`,
        thdV,
        estadoV: clasificarThdTension(thdV),
        thdI: presentarThdI(medicion?.thd_i_pct, medicion?.thd_i_fiable),
      }
    })
})
</script>

<template>
  <BaseCard titulo="Distorsión armónica (THD)">
    <p class="mb-3 text-xs text-dm-text-muted">Límite THD(V) ≤ {{ UMBRAL_THD_V_MAX_PCT }} %</p>
    <ul class="space-y-3">
      <li v-for="fila in filas" :key="fila.letra" class="space-y-1 text-sm">
        <span class="font-semibold text-dm-text-0">{{ fila.titulo }}</span>

        <div class="flex items-baseline justify-between gap-2">
          <span class="text-dm-text-muted">THD_V</span>
          <span class="flex items-baseline gap-2">
            <span
              v-if="fila.thdV !== null"
              :data-test="`thd-v-valor-${fila.letra}`"
              class="font-semibold tabular-nums"
              >{{ formatear(fila.thdV) }} %</span
            >
            <span :data-test="`thd-v-estado-${fila.letra}`" class="text-xs">{{
              ETIQUETA_ESTADO[fila.estadoV]
            }}</span>
          </span>
        </div>

        <div class="flex items-baseline justify-between gap-2">
          <span class="text-dm-text-muted">THD_I</span>
          <span v-if="fila.thdI.tipo === 'valor'" class="flex items-baseline gap-2">
            <span :data-test="`thd-i-valor-${fila.letra}`" class="font-semibold tabular-nums"
              >{{ formatear(fila.thdI.valorPct) }} %</span
            >
          </span>
          <span
            v-else-if="fila.thdI.tipo === 'sin_medicion'"
            class="flex flex-col items-end text-right"
          >
            <span :data-test="`thd-i-sin-dato-${fila.letra}`" class="text-xs font-medium">
              Sin dato
            </span>
            <span :data-test="`thd-i-motivo-${fila.letra}`" class="text-xs text-dm-text-muted">
              {{ fila.thdI.motivo }}
            </span>
          </span>
          <span v-else class="flex flex-col items-end text-right">
            <span :data-test="`thd-i-sin-dato-${fila.letra}`" class="text-xs font-medium">
              Sin dato fiable
            </span>
            <span :data-test="`thd-i-motivo-${fila.letra}`" class="text-xs text-dm-text-muted">
              {{ fila.thdI.motivo }}
            </span>
            <details
              v-if="fila.thdI.valorCrudoPct !== null"
              :data-test="`thd-i-detalle-${fila.letra}`"
              class="mt-1 text-xs text-dm-text-muted"
            >
              <summary class="cursor-pointer">Ver valor crudo</summary>
              <span class="tabular-nums">{{ formatear(fila.thdI.valorCrudoPct) }} %</span>
            </details>
          </span>
        </div>
      </li>
    </ul>
  </BaseCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import type { Alerta } from '@/core/types/alerta'
import {
  esAdvertencia,
  esCritica,
  esDeInstalacion,
  formatearDuracion,
  formatearTipoAlerta,
  obtenerAccionRecomendada,
  obtenerFase,
} from '@/features/telemetria/dominio/alerta'
import MomentoAlerta from '@/features/telemetria/components/MomentoAlerta.vue'

const props = defineProps<{
  alerta: Alerta
}>()

// En estas alarmas el backend guarda ahí instrucciones para trabajar adentro del tablero (#327).
const notas = computed(() => (esDeInstalacion(props.alerta) ? null : props.alerta.observaciones))

const emit = defineEmits<{ (e: 'resolver', id: number): void }>()

function resolver(id: number): void {
  emit('resolver', id)
}
</script>

<template>
  <li
    class="flex flex-col justify-between gap-2.5 rounded-xl border p-3 transition sm:flex-row sm:items-center"
    :class="{
      'border-dm-danger/40 bg-dm-danger/10 shadow-sm':
        esCritica(alerta.severidad) && !alerta.esta_resuelta,
      'border-dm-warning/40 bg-dm-warning/10 shadow-sm':
        esAdvertencia(alerta.severidad) && !alerta.esta_resuelta,
      'border-dm-text-0/10 bg-dm-surface-1/40 opacity-75': alerta.esta_resuelta,
    }"
  >
    <!-- Lado Izquierdo: Badges + Mensaje + Telemetría -->
    <div class="flex flex-col gap-1.5 sm:max-w-[75%]">
      <div class="flex flex-wrap items-center gap-1.5">
        <!-- Glifo Geométrico y Prioridad ISA-18.2 (Prioridades 1, 2, 3) -->
        <span
          data-test="glifo-alarma-isa"
          class="inline-flex h-4.5 px-1.5 items-center justify-center rounded border font-mono text-[10px] font-extrabold tracking-tight"
          :class="{
            'bg-dm-danger/20 text-dm-danger border-dm-danger/40': esCritica(alerta.severidad),
            'bg-dm-warning/20 text-dm-warning border-dm-warning/40': esAdvertencia(
              alerta.severidad,
            ),
            'bg-cyan-500/15 text-cyan-400 border-cyan-500/30':
              !esCritica(alerta.severidad) && !esAdvertencia(alerta.severidad),
          }"
          :title="
            esCritica(alerta.severidad)
              ? 'Prioridad 1 (Crítica / Disparo)'
              : esAdvertencia(alerta.severidad)
                ? 'Prioridad 2 (Advertencia / Riesgo ENRE)'
                : 'Prioridad 3 (Informativa)'
          "
        >
          {{
            esCritica(alerta.severidad) ? '[▲]' : esAdvertencia(alerta.severidad) ? '[◆]' : '[■]'
          }}
        </span>

        <!-- Badge de Severidad -->
        <span
          class="rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
          :class="{
            'bg-dm-danger/20 text-dm-danger border border-dm-danger/30': esCritica(
              alerta.severidad,
            ),
            'bg-dm-warning/20 text-dm-warning border border-dm-warning/30': esAdvertencia(
              alerta.severidad,
            ),
            'bg-dm-text-muted/20 text-dm-text-muted':
              !esCritica(alerta.severidad) && !esAdvertencia(alerta.severidad),
          }"
        >
          {{ formatearTipoAlerta(alerta.tipo_alerta) }}
        </span>

        <!-- Badge y Glifo No Cromático de Conductor / Fase (ISO 9241-220 / Issue #75) -->
        <span
          v-if="obtenerFase(alerta) === 'R'"
          data-test="badge-fase-R"
          class="inline-flex h-4.5 px-1.5 items-center justify-center rounded border bg-dm-fase-r/20 text-[10px] font-bold text-[#d97706] border-dm-fase-r/40 font-mono"
          title="Conductor Fase R (L1) - Marrón"
        >
          [R / L1]
        </span>
        <span
          v-else-if="obtenerFase(alerta) === 'S'"
          data-test="badge-fase-S"
          class="inline-flex h-4.5 px-1.5 items-center justify-center rounded border bg-neutral-800 text-[10px] font-bold text-neutral-200 border-neutral-600 font-mono"
          title="Conductor Fase S (L2) - Negro"
        >
          [S / L2]
        </span>
        <span
          v-else-if="obtenerFase(alerta) === 'T'"
          data-test="badge-fase-T"
          class="inline-flex h-4.5 px-1.5 items-center justify-center rounded border bg-red-500/20 text-[10px] font-bold text-red-400 border-red-500/40 font-mono"
          title="Conductor Fase T (L3) - Rojo"
        >
          [T / L3]
        </span>
        <span
          v-else-if="obtenerFase(alerta) === 'N'"
          data-test="badge-fase-N"
          class="inline-flex h-4.5 px-1.5 items-center justify-center rounded border bg-sky-500/20 text-[10px] font-bold text-sky-400 border-sky-500/40 font-mono"
          title="Conductor Neutro - Celeste"
        >
          [N]
        </span>
        <span
          v-else-if="obtenerFase(alerta) === '3F' || obtenerFase(alerta) === 'TOTAL'"
          data-test="badge-fase-3F"
          class="inline-flex h-4.5 px-1.5 items-center justify-center rounded border bg-dm-primary/15 text-[10px] font-extrabold text-dm-primary border-dm-primary/40"
          title="Magnitud Consolidada Trifásica (3Φ)"
        >
          3Φ
        </span>

        <!-- Timestamp de Disparo -->
        <MomentoAlerta class="text-[11px]" :iso="alerta.disparada_en" />
      </div>

      <!-- Mensaje descriptivo -->
      <p class="text-xs sm:text-sm font-medium text-dm-text-0">
        {{ alerta.mensaje }}
      </p>

      <!-- Acción recomendada de diagnóstico electromecánico -->
      <div
        v-if="obtenerAccionRecomendada(alerta)"
        data-test="accion-recomendada"
        class="mt-0.5 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium border"
        :class="{
          'bg-dm-danger/10 text-dm-danger border-dm-danger/30': esCritica(alerta.severidad),
          'bg-dm-warning/10 text-dm-warning border-dm-warning/30': !esCritica(alerta.severidad),
        }"
      >
        <svg class="h-3.5 w-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <span>{{ obtenerAccionRecomendada(alerta) }}</span>
      </div>

      <!-- Telemetría física y metadatos de ingeniería -->
      <div
        v-if="alerta.valor_medido !== null && alerta.valor_medido !== undefined"
        class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-dm-text-muted"
      >
        <span>
          Medido:
          <strong class="text-dm-text-0">
            {{ alerta.valor_medido }} {{ alerta.unidad ?? '' }}
          </strong>
        </span>
        <span v-if="alerta.valor_umbral !== null && alerta.valor_umbral !== undefined">
          Umbral:
          <strong class="text-dm-text-0">
            {{ alerta.valor_umbral }} {{ alerta.unidad ?? '' }}
          </strong>
        </span>
      </div>

      <!-- Metadatos de Resolución (duración y observaciones) -->
      <div
        v-if="alerta.esta_resuelta && (alerta.duracion_segundos || notas)"
        class="mt-1 flex flex-col gap-0.5 rounded-md bg-dm-surface-0/60 p-2 text-[11px] text-dm-text-muted border border-dm-text-0/5"
      >
        <span v-if="alerta.duracion_segundos">
          ⏱️ <strong>Duración:</strong> {{ formatearDuracion(alerta.duracion_segundos) }}
        </span>
        <span v-if="notas"> 📝 <strong>Notas:</strong> {{ notas }} </span>
      </div>
    </div>

    <!-- Lado Derecho: Estado / Botón Resolver -->
    <div class="flex items-center justify-end gap-2 shrink-0">
      <span
        v-if="alerta.esta_resuelta"
        data-test="badge-resuelta"
        class="inline-flex items-center gap-1 rounded-md bg-dm-success/15 px-2 py-1 text-xs font-semibold text-dm-success"
      >
        <svg
          class="h-3.5 w-3.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2.5"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
        </svg>
        Resuelta
      </span>

      <button
        v-else
        :data-test="`boton-resolver-${alerta.id}`"
        type="button"
        class="rounded-lg bg-dm-danger/15 border border-dm-danger/30 px-3 py-1.5 text-xs font-bold text-dm-danger transition-all duration-150 ease-out hover:bg-dm-danger/25 hover:border-dm-danger/50 active:scale-95 cursor-pointer shadow-sm touch-manipulation"
        @click="resolver(alerta.id)"
      >
        Resolver
      </button>
    </div>
  </li>
</template>

<script setup lang="ts">
import type { NodoResumen } from '@/core/types/plantaUnifilar'
import { clasificarFactorPotencia } from '@/features/telemetria/dominio/calidadEnergia'
import {
  formatearFactorPotencia,
  formatearPotencia,
  formatearPotenciaReactiva,
} from '@/shared/utils/format'
import { computed } from 'vue'

const props = defineProps<{
  nombreNodo?: string
  resumenNodo?: NodoResumen | null
  cargandoNodo?: boolean
  errorNodo?: string | null
}>()

const potenciaActivaNodo = computed(() =>
  formatearPotencia(props.resumenNodo?.potencia_activa_total_w ?? null),
)

const potenciaReactivaNodo = computed(() =>
  formatearPotenciaReactiva(props.resumenNodo?.potencia_reactiva_total_var ?? null),
)

const potenciaAparenteNodo = computed(() =>
  formatearPotencia(props.resumenNodo?.potencia_aparente_total_va ?? null),
)

const cosPhiAgregadoTexto = computed(() =>
  formatearFactorPotencia(props.resumenNodo?.factor_desplazamiento_total ?? null),
)

const estadoCosPhiNodo = computed(() =>
  clasificarFactorPotencia(props.resumenNodo?.factor_desplazamiento_total ?? null),
)

const cantidadDispositivosNodo = computed(() => props.resumenNodo?.dispositivos_ids.length ?? 0)
const dispositivosSinDatoNodo = computed(() => props.resumenNodo?.dispositivos_sin_dato.length ?? 0)
</script>

<template>
  <section
    class="flex h-full min-h-0 flex-col rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 shadow-lg backdrop-blur sm:p-5"
  >
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-lg font-semibold text-dm-text-0">
        Telemetría agregada · <span data-test="nombre-nodo">{{ nombreNodo }}</span>
      </h2>

      <div class="flex flex-wrap items-center gap-2">
        <span
          data-test="badge-cantidad-dispositivos"
          class="inline-flex items-center rounded-md bg-dm-surface-1/60 px-2 py-0.5 text-xs text-dm-text-muted"
        >
          {{ cantidadDispositivosNodo }} dispositivo{{ cantidadDispositivosNodo === 1 ? '' : 's' }}
        </span>
      </div>
    </div>

    <div
      v-if="errorNodo"
      data-test="error-resumen-nodo"
      role="alert"
      class="mb-3 rounded-lg border border-dm-danger/30 bg-dm-danger/10 px-3 py-2 text-xs text-dm-danger"
    >
      ⚠️ {{ errorNodo }}
    </div>

    <div
      v-else-if="cargandoNodo"
      data-test="cargando-resumen-nodo"
      role="status"
      class="mb-3 h-9 animate-pulse rounded-lg bg-dm-surface-1/60"
    >
      <span class="sr-only">Cargando telemetría del nodo…</span>
    </div>

    <p
      v-if="!errorNodo && dispositivosSinDatoNodo > 0"
      data-test="aviso-dispositivos-sin-dato"
      role="alert"
      class="mb-3 rounded-lg border border-dm-warning/30 bg-dm-warning/10 px-3 py-2 text-xs text-dm-warning"
    >
      ⚠️ {{ dispositivosSinDatoNodo }} de {{ cantidadDispositivosNodo }} dispositivos de este nodo
      no reportaron dato reciente — el agregado no los incluye mientras tanto.
    </p>

    <!-- Grilla de KPIs del nodo agregado: Potencia 3Φ + cos φ + Aparente -->
    <div class="mb-3.5 grid grid-cols-2 gap-2.5 sm:gap-3">
      <div
        class="flex flex-col justify-between rounded-xl border border-dm-primary/20 bg-dm-surface-1/50 p-2.5 sm:p-3 shadow-inner"
      >
        <span class="text-[11px] font-semibold text-dm-text-muted"
          >Potencia Activa 3Φ (Agregada)</span
        >
        <div class="mt-1 flex items-baseline justify-between gap-1">
          <span
            data-test="kpi-potencia-activa-nodo"
            class="text-lg font-extrabold tracking-tight sm:text-xl text-dm-text-0"
          >
            {{ potenciaActivaNodo }}
          </span>
          <span class="rounded bg-dm-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-dm-primary">
            3Φ
          </span>
        </div>
      </div>

      <div
        class="flex flex-col justify-between rounded-xl border border-dm-text-0/5 bg-dm-surface-1/50 p-2.5 sm:p-3 shadow-inner"
      >
        <span class="text-[11px] font-semibold text-dm-text-muted"
          >cos φ Agregado ⓘ</span
        >
        <div class="mt-1 flex items-baseline justify-between gap-1">
          <span
            data-test="kpi-cos-phi-agregado"
            class="text-lg font-extrabold tracking-tight sm:text-xl text-dm-text-0"
          >
            {{ cosPhiAgregadoTexto }}
          </span>
          <span
            v-if="estadoCosPhiNodo !== 'vacio'"
            class="rounded px-1.5 py-0.5 text-[10px] font-bold"
            :class="{
              'bg-dm-success/15 text-dm-success': estadoCosPhiNodo === 'optimo',
              'bg-dm-warning/15 text-dm-warning': estadoCosPhiNodo === 'advertencia',
              'bg-dm-fase-r/20 text-[#d97706]': estadoCosPhiNodo === 'critico',
            }"
            title="Clasificado por umbral normativo ENRE — no es un veredicto de penalización tarifaria, eso se evalúa por dispositivo."
          >
            {{
              estadoCosPhiNodo === 'optimo'
                ? 'ÓPTIMO'
                : estadoCosPhiNodo === 'advertencia'
                  ? 'ALERTA'
                  : 'FP CRÍTICO'
            }}
          </span>
        </div>
      </div>
    </div>

    <!-- KPIs secundarios: Potencia Reactiva y Aparente -->
    <div class="grid grid-cols-2 gap-2.5 sm:gap-3">
      <div class="rounded-xl bg-dm-surface-1/60 p-2.5 sm:p-3">
        <span class="text-[11px] font-semibold text-dm-text-muted">Potencia Reactiva Total</span>
        <div
          data-test="kpi-potencia-reactiva-nodo"
          class="mt-1 text-sm font-extrabold text-dm-text-0"
        >
          {{ potenciaReactivaNodo }}
        </div>
      </div>
      <div class="rounded-xl bg-dm-surface-1/60 p-2.5 sm:p-3">
        <span class="text-[11px] font-semibold text-dm-text-muted">Potencia Aparente</span>
        <div
          data-test="kpi-potencia-aparente-nodo"
          class="mt-1 text-sm font-extrabold text-dm-text-0"
        >
          {{ potenciaAparenteNodo }}
        </div>
      </div>
    </div>
  </section>
</template>

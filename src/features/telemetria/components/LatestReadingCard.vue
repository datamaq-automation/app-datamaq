<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

import type { AcumuladoEnergia, LecturaInstantanea } from '@/core/types/telemetria'
import PhaseReadingsTable from '@/features/telemetria/components/PhaseReadingsTable.vue'
import { EDAD_LECTURA_OBSOLETA_MS, EDAD_LECTURA_TICK_MS } from '@/shared/config/constants'
import {
  esObsoleto,
  formatearEdadRelativa,
  formatearFactorPotencia,
  formatearFecha,
  formatearPotencia,
  formatearPotenciaReactiva,
} from '@/shared/utils/format'

const props = defineProps<{
  instantanea: LecturaInstantanea | null
  energia?: AcumuladoEnergia | null
  fasesConTi?: string | null
}>()

const now = ref(new Date())
let timerId: ReturnType<typeof setInterval> | null = null

onMounted(() => {
  timerId = setInterval(() => {
    now.value = new Date()
  }, EDAD_LECTURA_TICK_MS)
})

onUnmounted(() => {
  if (timerId !== null) {
    clearInterval(timerId)
    timerId = null
  }
})

const edadTexto = computed(() =>
  formatearEdadRelativa(props.instantanea?.registrado_en ?? null, now.value),
)

const obsoleto = computed(() =>
  esObsoleto(props.instantanea?.registrado_en ?? null, now.value, EDAD_LECTURA_OBSOLETA_MS),
)

const fechaLectura = computed(() => formatearFecha(props.instantanea?.registrado_en ?? null))

const potenciaTotal = computed(() =>
  formatearPotencia(props.instantanea?.potencia_activa_total_W ?? null),
)

const factorPotencia = computed(() =>
  formatearFactorPotencia(props.instantanea?.factor_potencia_total ?? null),
)

const analitica = computed(() => props.instantanea?.analitica ?? null)

const estadoFp = computed(() => {
  if (analitica.value?.estado_fp) {
    switch (analitica.value.estado_fp) {
      case 'OPTIMO':
        return 'optimo'
      case 'ADVERTENCIA':
        return 'advertencia'
      case 'PENALIZADO':
        return 'critico'
      case 'SIN_DATOS':
        // Abstención explícita del backend: sin medición no hay veredicto, se oculta el badge.
        return 'vacio'
    }
  }
  const fp = props.instantanea?.factor_potencia_total
  if (fp === null || fp === undefined || Number.isNaN(fp)) return 'vacio'
  if (fp >= 0.95) return 'optimo'
  if (fp >= 0.85) return 'advertencia'
  return 'critico'
})

/**
 * Dimensionamiento de compensación: se muestra únicamente lo que dimensionó el backend.
 * Si el backend se abstiene (potencia activa por debajo de su umbral), no se estima nada acá:
 * recomendar un banco de capacitores sobre una carga en standby es peor que no decir nada.
 */
const compensacionTexto = computed(() => {
  if (!analitica.value?.requiere_compensacion) return null
  if (analitica.value.banco_sugerido_kvar !== null) {
    return `Banco: ${formatearPotenciaReactiva(analitica.value.banco_sugerido_kvar * 1000)}`
  }
  if (analitica.value.potencia_reactiva_a_compensar_kvar !== null) {
    return `Comp. Qc: ${formatearPotenciaReactiva(analitica.value.potencia_reactiva_a_compensar_kvar * 1000)}`
  }
  return null
})
</script>

<template>
  <section
    class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 shadow-lg backdrop-blur sm:p-5"
  >
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-lg font-semibold text-dm-text-0">Última lectura</h2>
      <div class="flex flex-wrap items-center gap-2">
        <span
          v-if="obsoleto"
          data-test="badge-obsoleto"
          class="inline-flex items-center rounded-md bg-dm-warning/15 px-2 py-0.5 text-xs font-semibold text-dm-warning"
          title="Lectura desactualizada (sin datos recientes en vivo)"
        >
          Obsoleto
        </span>
        <span
          data-test="edad-lectura"
          class="inline-flex items-center rounded-md bg-dm-surface-1/60 px-2 py-0.5 text-xs text-dm-text-muted"
          title="Tiempo transcurrido desde la última lectura"
        >
          {{ edadTexto }}
        </span>
        <span
          data-test="fecha-lectura"
          class="inline-flex items-center gap-1.5 rounded-md bg-dm-surface-1/60 px-2 py-0.5 text-xs text-dm-text-muted"
          title="Fecha y hora de la última lectura registrada"
        >
          <svg
            class="h-3.5 w-3.5 opacity-70"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            stroke-width="2"
            aria-hidden="true"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span>{{ fechaLectura }}</span>
        </span>
      </div>
    </div>

    <!-- Banner superior de KPIs Trifásicos: Potencia Activa 3Φ (Pot III) y Factor de Potencia -->
    <div class="mb-3.5 grid grid-cols-2 gap-2.5 sm:gap-3">
      <div
        class="flex flex-col justify-between rounded-xl border border-dm-primary/20 bg-dm-surface-1/50 p-2.5 sm:p-3 shadow-inner"
      >
        <span class="text-[11px] font-semibold text-dm-text-muted"
          >Potencia Activa 3Φ (Pot III)</span
        >
        <div class="mt-1 flex items-baseline justify-between gap-1">
          <span
            data-test="kpi-potencia-trifasica"
            class="text-lg font-extrabold tracking-tight sm:text-xl text-dm-text-0"
          >
            {{ potenciaTotal }}
          </span>
          <span
            class="rounded bg-dm-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-dm-primary"
          >
            3Φ
          </span>
        </div>
      </div>

      <div
        class="flex flex-col justify-between rounded-xl border border-dm-text-0/5 bg-dm-surface-1/50 p-2.5 sm:p-3 shadow-inner"
      >
        <span class="text-[11px] font-semibold text-dm-text-muted">Factor de Potencia (FP)</span>
        <div class="mt-1 flex items-baseline justify-between gap-1">
          <span
            data-test="kpi-factor-potencia"
            class="text-lg font-extrabold tracking-tight sm:text-xl text-dm-text-0"
          >
            {{ factorPotencia }}
          </span>
          <span
            v-if="estadoFp !== 'vacio'"
            class="rounded px-1.5 py-0.5 text-[10px] font-bold"
            :class="{
              'bg-dm-success/15 text-dm-success': estadoFp === 'optimo',
              'bg-dm-warning/15 text-dm-warning': estadoFp === 'advertencia',
              'bg-dm-danger/15 text-dm-danger': estadoFp === 'critico',
            }"
          >
            {{
              estadoFp === 'optimo' ? 'ÓPTIMO' : estadoFp === 'advertencia' ? 'ALERTA' : 'PENALIZA'
            }}
          </span>
        </div>

        <!-- Indicador de Potencia Reactiva a Compensar (Qc / Banco Sugerido por Backend) -->
        <div
          v-if="compensacionTexto"
          data-test="badge-compensacion-reactiva"
          class="mt-1.5 flex items-center gap-1 text-[10px] font-semibold text-dm-warning"
          title="Potencia reactiva estimada a compensar para alcanzar FP = 0.95"
        >
          <span>⚡ {{ compensacionTexto.split(':')[0] }}:</span>
          <strong>{{ compensacionTexto.split(':')[1]?.trim() }}</strong>
        </div>
      </div>
    </div>

    <PhaseReadingsTable :instantanea="instantanea" :fases-con-ti="fasesConTi" />
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

import type { AcumuladoEnergia, LecturaInstantanea } from '@/core/types/telemetria'
import type { NodoResumen } from '@/core/types/plantaUnifilar'
import PhaseReadingsTable from '@/features/telemetria/components/PhaseReadingsTable.vue'
import { clasificarFactorPotencia } from '@/features/telemetria/dominio/calidadEnergia'
import { EDAD_LECTURA_OBSOLETA_MS, EDAD_LECTURA_TICK_MS } from '@/shared/config/constants'
import { caracterReactivo } from '@/shared/electrotecnia/potencia'
import {
  esObsoleto,
  formatearEdadRelativa,
  formatearFactorPotencia,
  formatearFecha,
  formatearPotencia,
} from '@/shared/utils/format'

const props = defineProps<{
  instantanea?: LecturaInstantanea | null
  energia?: AcumuladoEnergia | null
  fasesConTi?: string | null
  resumenNodo?: NodoResumen | null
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

const diagnostico = computed(() => props.instantanea?.diagnostico_instalacion ?? null)

const esEstimacionSimetrica = computed(
  () =>
    diagnostico.value?.estado_metrologico === 'DEGRADADO' &&
    typeof diagnostico.value?.potencia_estimada_simetrica_w === 'number',
)

const potenciaTotal = computed(() => {
  if (esEstimacionSimetrica.value && diagnostico.value?.potencia_estimada_simetrica_w != null) {
    return formatearPotencia(diagnostico.value.potencia_estimada_simetrica_w)
  }
  return formatearPotencia(props.instantanea?.potencia_activa_total_W ?? null)
})

const potenciaBrutaTotal = computed(() =>
  formatearPotencia(props.instantanea?.potencia_activa_total_W ?? null),
)

const esEstimacionSimetricaFp = computed(
  () =>
    esEstimacionSimetrica.value &&
    typeof diagnostico.value?.factor_potencia_estimado_simetrico === 'number',
)

const factorPotencia = computed(() => {
  if (
    esEstimacionSimetricaFp.value &&
    diagnostico.value?.factor_potencia_estimado_simetrico != null
  ) {
    return formatearFactorPotencia(diagnostico.value.factor_potencia_estimado_simetrico)
  }
  return formatearFactorPotencia(props.instantanea?.factor_potencia_total ?? null)
})

// Carácter de la carga (convención de carga: Q + inductiva, − capacitiva). Con estimación
// simétrica no se muestra: el signo de Q de la medición bruta no es confiable y la estimación no
// lo trae.
const caracterFp = computed(() => {
  if (esEstimacionSimetricaFp.value || !props.instantanea) return null
  const caracter = caracterReactivo(
    props.instantanea.phi_total_grados,
    props.instantanea.potencia_reactiva_total_VAR,
  )
  if (caracter === null) return null
  return caracter === 'inductivo' ? 'Inductivo' : 'Capacitivo'
})

const factorPotenciaBruto = computed(() =>
  formatearFactorPotencia(props.instantanea?.factor_potencia_total ?? null),
)

const analitica = computed(() => props.instantanea?.analitica ?? null)

const estadoFp = computed(() => {
  const fpParaClasificar = esEstimacionSimetricaFp.value
    ? diagnostico.value?.factor_potencia_estimado_simetrico
    : props.instantanea?.factor_potencia_total
  return clasificarFactorPotencia(fpParaClasificar, analitica.value?.estado_fp)
})

// El backend distingue "FP crítico" (umbral) de "penalización confirmada" (requiere_compensacion):
// una categoría tarifaria exenta puede tener FP crítico sin que se le cargue penalización (D-11).
const etiquetaEstadoFp = computed(() => {
  if (estadoFp.value === 'optimo') return 'ÓPTIMO'
  if (estadoFp.value === 'advertencia') return 'ALERTA'
  return analitica.value?.requiere_compensacion ? 'PENALIZA' : 'FP CRÍTICO'
})
</script>

<template>
  <section
    class="flex h-full min-h-0 flex-col rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 shadow-lg backdrop-blur sm:p-5"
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

    <!-- Banner superior de KPIs Trifásicos -->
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
            v-if="!esEstimacionSimetrica"
            class="rounded bg-dm-primary/15 px-1.5 py-0.5 text-[10px] font-bold text-dm-primary"
          >
            3Φ
          </span>
          <span
            v-else
            data-test="badge-potencia-estimada"
            class="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300"
            title="Estimación simétrica (3 × P_S) ante anomalía metrológica de TI en canal R"
          >
            ⚡ Estimado 3Φ
          </span>
        </div>
        <div
          v-if="esEstimacionSimetrica"
          data-test="kpi-potencia-bruta-subtitulo"
          class="mt-1.5 flex items-center justify-between border-t border-dm-text-0/10 pt-1 text-[10px] text-dm-text-muted"
        >
          <span>Medición bruta:</span>
          <span class="font-mono font-medium text-dm-text-0/75">{{ potenciaBrutaTotal }}</span>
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
            v-if="!esEstimacionSimetricaFp && estadoFp !== 'vacio'"
            class="rounded px-1.5 py-0.5 text-[10px] font-bold"
            :class="{
              'bg-dm-success/15 text-dm-success': estadoFp === 'optimo',
              'bg-dm-warning/15 text-dm-warning': estadoFp === 'advertencia',
              'bg-dm-fase-r/20 text-[#d97706]': estadoFp === 'critico',
            }"
          >
            {{ etiquetaEstadoFp }}
          </span>
          <span
            v-else-if="esEstimacionSimetricaFp"
            data-test="badge-fp-estimado"
            class="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400"
            title="Estimación simétrica a partir de la fase sana ante anomalía metrológica de TI en canal R"
          >
            ⚡ Estimado
          </span>
        </div>
        <span
          v-if="caracterFp"
          data-test="kpi-fp-caracter"
          class="mt-0.5 text-[11px] font-semibold text-dm-text-muted"
          :title="
            caracterFp === 'Inductivo'
              ? 'Corriente en atraso respecto de la tensión (Q > 0): cargas con motores o transformadores'
              : 'Corriente en adelanto respecto de la tensión (Q < 0): típico de capacitores sobrecompensando'
          "
          >{{ caracterFp }}</span
        >
        <div
          v-if="esEstimacionSimetricaFp"
          data-test="kpi-fp-bruto-subtitulo"
          class="mt-1.5 flex items-center justify-between border-t border-dm-text-0/10 pt-1 text-[10px] text-dm-text-muted"
        >
          <span>Medición bruta:</span>
          <span class="font-mono font-medium text-dm-text-0/75">{{ factorPotenciaBruto }}</span>
        </div>
        <div
          v-if="analitica?.requiere_compensacion && analitica.banco_sugerido_kvar != null"
          data-test="badge-compensacion-reactiva"
          class="mt-1.5 flex items-center justify-between border-t border-dm-text-0/10 pt-1 text-[10px] text-dm-text-muted"
        >
          <span>Banco sugerido:</span>
          <span class="font-mono font-medium text-dm-text-0/75">
            {{ analitica.banco_sugerido_kvar.toFixed(2) }} kVAR
          </span>
        </div>
      </div>
    </div>

    <div class="flex min-h-0 flex-1 flex-col overflow-hidden">
      <PhaseReadingsTable
        :instantanea="instantanea ?? null"
        :fases-con-ti="fasesConTi"
        :resumen-nodo="resumenNodo ?? null"
      />
    </div>
  </section>
</template>

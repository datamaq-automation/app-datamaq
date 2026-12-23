<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import type { AcumuladoEnergia, LecturaInstantanea } from '@/core/types/telemetria'
import type { NodoResumen } from '@/core/types/plantaUnifilar'
import PhaseReadingsTable from '@/features/telemetria/components/PhaseReadingsTable.vue'
import SparklineTendencia from '@/features/telemetria/components/SparklineTendencia.vue'
import {
  clasificarFactorPotencia,
  obtenerTooltipFactorPotencia,
} from '@/features/telemetria/dominio/calidadEnergia'
import { esInstalacionMonofasica } from '@/features/telemetria/dominio/configuracionFases'
import { AVISAR_SI_SE_REPITE, AVISO_TABLERO } from '@/features/telemetria/dominio/seguridad'
import { caracterReactivo } from '@/shared/electrotecnia/potencia'
import { formatearFactorPotencia, formatearPotencia } from '@/shared/utils/format'
import SeccionPlegable from '@/shared/ui/SeccionPlegable.vue'

const props = withDefaults(
  defineProps<{
    instantanea?: LecturaInstantanea | null
    energia?: AcumuladoEnergia | null
    fasesConTi?: string | null
    resumenNodo?: NodoResumen | null
    /** Sección del detalle por fase y si arranca abierta (usePlegadoRecordado). */
    claveDetalle?: string
    detalleAbierto?: boolean
  }>(),
  {
    instantanea: null,
    energia: null,
    fasesConTi: null,
    resumenNodo: null,
    claveDetalle: 'fases-equipo',
    detalleAbierto: true,
  },
)

// Tendencia de las últimas lecturas recibidas con la pantalla abierta.
const historialPotencia = ref<number[]>([])
const historialFp = ref<number[]>([])
watch(
  () => props.instantanea,
  (nueva) => {
    const agregar = (serie: number[], valor: number | null | undefined) =>
      typeof valor === 'number' && !Number.isNaN(valor) ? [...serie.slice(-19), valor] : serie
    historialPotencia.value = agregar(historialPotencia.value, nueva?.potencia_activa_total_W)
    historialFp.value = agregar(historialFp.value, nueva?.factor_potencia_total)
  },
  { immediate: true },
)

const esMonofasico = computed(() => esInstalacionMonofasica(props.fasesConTi))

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

const tooltipEstadoFp = computed(() => obtenerTooltipFactorPotencia(estadoFp.value))

// El backend distingue "FP crítico" (umbral) de "penalización confirmada" (requiere_compensacion):
// una categoría tarifaria exenta puede tener FP crítico sin que se le cargue penalización (D-11).
const etiquetaEstadoFp = computed(() => {
  if (estadoFp.value === 'optimo') return 'ÓPTIMO'
  if (estadoFp.value === 'advertencia') return 'ALERTA'
  return analitica.value?.requiere_compensacion ? 'PENALIZA' : 'FP CRÍTICO'
})
</script>

<template>
  <section class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 sm:p-5">
    <h2 class="sr-only">Última lectura</h2>

    <!-- Alarma: fuera del detalle plegable para que se vea siempre. -->
    <div
      v-if="diagnostico && diagnostico.estado_metrologico !== 'CONFIABLE'"
      data-test="banner-diagnostico-instalacion"
      class="mb-3 rounded-lg border border-dm-warning/30 bg-dm-warning/10 p-2.5 text-xs text-dm-warning"
    >
      <div class="flex items-center gap-1.5 font-bold text-dm-warning">
        <svg
          class="h-4 w-4 shrink-0 text-dm-warning"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
        <span>Estado de Instalación: {{ diagnostico.estado_metrologico }}</span>
      </div>
      <p v-if="diagnostico.potencia_estimada_simetrica_w" class="mt-1 text-dm-text-muted">
        Potencia simétrica estimada:
        <strong class="text-dm-text-0"
          >{{ Math.round(diagnostico.potencia_estimada_simetrica_w / 1000) }} kW</strong
        >
      </p>
      <!-- `accion_correctiva_sugerida` no se muestra: pide mover sensores adentro del tablero (#327). -->
      <p class="mt-1">
        <template v-if="diagnostico.fases_comprometidas.length > 0">
          Fases con medición dudosa: {{ diagnostico.fases_comprometidas.join(', ') }}.
        </template>
        {{ AVISAR_SI_SE_REPITE }} {{ AVISO_TABLERO }}
      </p>
    </div>

    <div class="flex flex-wrap gap-x-8 gap-y-3">
      <div>
        <span class="text-xs text-dm-text-muted">Potencia activa</span>
        <div class="flex flex-wrap items-baseline gap-2">
          <span
            data-test="kpi-potencia-trifasica"
            class="text-3xl font-bold tracking-tight text-dm-text-0 font-mono tabular-nums"
          >
            {{ potenciaTotal }}
          </span>
          <SparklineTendencia
            v-if="historialPotencia.length > 1"
            :valores="historialPotencia"
            etiqueta="Tendencia de la potencia activa"
            class="text-dm-text-muted"
            data-test="sparkline-potencia-total"
          />
          <span
            v-if="esEstimacionSimetrica"
            data-test="badge-potencia-estimada"
            class="rounded bg-dm-warning/20 px-1.5 py-0.5 text-[10px] font-bold text-dm-warning"
            title="Estimación simétrica (3 × P_S) ante anomalía metrológica de TI en canal R"
          >
            Estimado 3Φ
          </span>
        </div>
        <div
          v-if="esEstimacionSimetrica"
          data-test="kpi-potencia-bruta-subtitulo"
          class="mt-1.5 flex gap-2 text-xs text-dm-text-muted"
        >
          <span>Medición bruta:</span>
          <span class="font-mono font-medium text-dm-text-0/75">{{ potenciaBrutaTotal }}</span>
        </div>
      </div>

      <div>
        <span class="text-xs text-dm-text-muted">Factor de potencia</span>
        <div class="flex flex-wrap items-baseline gap-2">
          <span
            data-test="kpi-factor-potencia"
            :title="tooltipEstadoFp"
            class="text-3xl font-bold tracking-tight text-dm-text-0 font-mono tabular-nums"
          >
            {{ factorPotencia }}
          </span>
          <SparklineTendencia
            v-if="historialFp.length > 1"
            :valores="historialFp"
            etiqueta="Tendencia del factor de potencia"
            class="text-dm-text-muted"
            data-test="sparkline-cosphi-total"
          />
          <span
            v-if="!esEstimacionSimetricaFp && estadoFp !== 'vacio'"
            data-test="badge-estado-fp"
            class="rounded px-1.5 py-0.5 text-[10px] font-bold"
            :class="{
              'bg-dm-success/15 text-dm-success': estadoFp === 'optimo',
              'bg-dm-warning/15 text-dm-warning': estadoFp === 'advertencia',
              'bg-red-500/20 text-red-500': estadoFp === 'critico',
            }"
            :title="tooltipEstadoFp"
          >
            {{ etiquetaEstadoFp }}
          </span>
          <span
            v-else-if="esEstimacionSimetricaFp"
            data-test="badge-fp-estimado"
            class="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400"
            title="Estimación simétrica a partir de la fase sana ante anomalía metrológica de TI en canal R"
          >
            Estimado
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
          class="mt-1.5 flex gap-2 text-xs text-dm-text-muted"
        >
          <span>Medición bruta:</span>
          <span class="font-mono font-medium text-dm-text-0/75">{{ factorPotenciaBruto }}</span>
        </div>
        <div
          v-if="analitica?.requiere_compensacion && analitica.banco_sugerido_kvar != null"
          data-test="badge-compensacion-reactiva"
          class="mt-1.5 flex gap-2 text-xs text-dm-text-muted"
        >
          <span>Banco sugerido:</span>
          <span class="font-mono font-medium text-dm-text-0/75">
            {{ analitica.banco_sugerido_kvar.toFixed(2) }} kVAR
          </span>
        </div>
      </div>
    </div>

    <SeccionPlegable
      class="mt-2"
      :titulo="esMonofasico ? 'Más mediciones' : 'Detalle por fase'"
      :clave="claveDetalle"
      :abierto-por-defecto="detalleAbierto"
    >
      <PhaseReadingsTable
        :instantanea="instantanea ?? null"
        :fases-con-ti="fasesConTi"
        :resumen-nodo="resumenNodo ?? null"
      />
    </SeccionPlegable>
  </section>
</template>

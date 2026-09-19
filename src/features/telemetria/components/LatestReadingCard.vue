<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

import type { NodoResumen } from '@/core/types/plantaUnifilar'
import type { AcumuladoEnergia, LecturaInstantanea } from '@/core/types/telemetria'
import PhaseReadingsTable from '@/features/telemetria/components/PhaseReadingsTable.vue'
import { clasificarFactorPotencia } from '@/features/telemetria/dominio/calidadEnergia'
import { dimensionarBancoCapacitores } from '@/features/telemetria/dominio/potencia'
import { esVeredictoPenalizacion } from '@/features/telemetria/dominio/penalizacionReactiva'
import { EDAD_LECTURA_OBSOLETA_MS, EDAD_LECTURA_TICK_MS } from '@/shared/config/constants'
import {
  esObsoleto,
  formatearEdadRelativa,
  formatearFactorPotencia,
  formatearFecha,
  formatearPotencia,
  formatearPotenciaReactiva,
} from '@/shared/utils/format'

/**
 * `modo="nodo"` reutiliza esta misma card para telemetría agregada (ex `NodoResumenCard.vue`,
 * eliminado). No es una simple reinterpretación del mismo dato: `ResumenNodoUnifilarDTO` (backend,
 * confirmado vía OpenAPI) no tiene `fase_r/s/t`, `analitica` ni `registrado_en` — un nodo no tiene
 * veredicto de penalización D-11 (eso se evalúa por dispositivo), ni lectura por fase, ni fecha de
 * lectura individual. Por eso en modo nodo no hay PENALIZA/estimación simétrica/compensación ni
 * tabla de fases: esos bloques dependen de datos que un agregado de nodo estructuralmente no tiene.
 */
const props = withDefaults(
  defineProps<{
    modo?: 'dispositivo' | 'nodo'
    instantanea?: LecturaInstantanea | null
    energia?: AcumuladoEnergia | null
    fasesConTi?: string | null
    nombreNodo?: string
    resumenNodo?: NodoResumen | null
    cargandoNodo?: boolean
    errorNodo?: string | null
  }>(),
  { modo: 'dispositivo' },
)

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

// D-11 resuelto en backend (2026-09-13): el motor de analítica ya evalúa la categoría tarifaria
// real (T1-R exenta, T1-G/T2/T3 alcanzadas) y emite requiere_compensacion/penalizacion_estimada_ars
// en consecuencia. "Monofásico" no es sinónimo de "exento" (T1-G con medición de reactiva también
// es monofásica y sí paga), así que el badge ya NO infiere la exención a partir de fasesConTi:
// usa el mismo veredicto de backend que enciende el banner de penalización.
const penalizaReactiva = computed(() => esVeredictoPenalizacion(analitica.value))

/**
 * Dimensionamiento de compensación: se muestra únicamente lo que dimensionó el backend.
 * Si el backend se abstiene (potencia activa por debajo de su umbral o metrología degradada),
 * no se estima nada acá: recomendar un banco de capacitores sobre fasores adulterados es un riesgo grave.
 */
const compensacion = computed(() => dimensionarBancoCapacitores(analitica.value))

const compensacionTexto = computed(() => {
  if (
    esEstimacionSimetrica.value ||
    analitica.value?.motivo_abstencion === 'METROLOGIA_DEGRADADA'
  ) {
    return null
  }
  if (!compensacion.value) return null
  return compensacion.value.tipo === 'banco'
    ? `Banco: ${formatearPotenciaReactiva(compensacion.value.potenciaVAR)}`
    : `Comp. Qc: ${formatearPotenciaReactiva(compensacion.value.potenciaVAR)}`
})

// --- Modo nodo: telemetría agregada (ver comentario junto a defineProps) ---
const potenciaActivaNodo = computed(() =>
  formatearPotencia(props.resumenNodo?.potencia_activa_total_w ?? null),
)
const potenciaReactivaNodo = computed(() =>
  formatearPotenciaReactiva(props.resumenNodo?.potencia_reactiva_total_var ?? null),
)
const cosPhiAgregadoTexto = computed(() =>
  formatearFactorPotencia(props.resumenNodo?.factor_desplazamiento_total ?? null),
)
/**
 * Clasificación por umbral normativo ENRE puro (sin segundo argumento `estadoAnalitica`) — un
 * nodo no tiene veredicto de backend, así que nunca puede dar "PENALIZA" (eso exige `analitica`,
 * inexistente acá). Solo ÓPTIMO/ALERTA/"FP CRÍTICO"/vacío.
 */
const estadoCosPhiNodo = computed(() =>
  clasificarFactorPotencia(props.resumenNodo?.factor_desplazamiento_total ?? null),
)
const cantidadDispositivosNodo = computed(() => props.resumenNodo?.dispositivos_ids.length ?? 0)
const dispositivosSinDatoNodo = computed(() => props.resumenNodo?.dispositivos_sin_dato.length ?? 0)
</script>

<template>
  <section
    class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 shadow-lg backdrop-blur sm:p-5"
  >
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 v-if="modo === 'nodo'" class="text-lg font-semibold text-dm-text-0">
        Telemetría agregada · <span data-test="nombre-nodo">{{ nombreNodo }}</span>
      </h2>
      <h2 v-else class="text-lg font-semibold text-dm-text-0">Última lectura</h2>

      <div v-if="modo === 'nodo'" class="flex flex-wrap items-center gap-2">
        <span
          data-test="badge-cantidad-dispositivos"
          class="inline-flex items-center rounded-md bg-dm-surface-1/60 px-2 py-0.5 text-xs text-dm-text-muted"
        >
          {{ cantidadDispositivosNodo }} dispositivo{{ cantidadDispositivosNodo === 1 ? '' : 's' }}
        </span>
      </div>
      <div v-else class="flex flex-wrap items-center gap-2">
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

    <template v-if="modo === 'nodo'">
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

      <!-- Grilla de KPIs del nodo agregado: 3 magnitudes, ninguna comparable 1 a 1 con las de un
           dispositivo (ver comentario junto a defineProps). -->
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div class="rounded-xl bg-dm-surface-1/60 p-3">
          <span class="text-[11px] font-semibold text-dm-text-muted">Potencia Activa Total</span>
          <div
            data-test="kpi-potencia-activa-nodo"
            class="mt-1 text-lg font-extrabold text-dm-text-0"
          >
            {{ potenciaActivaNodo }}
          </div>
        </div>
        <div class="rounded-xl bg-dm-surface-1/60 p-3">
          <span class="text-[11px] font-semibold text-dm-text-muted">Potencia Reactiva Total</span>
          <div
            data-test="kpi-potencia-reactiva-nodo"
            class="mt-1 text-lg font-extrabold text-dm-text-0"
          >
            {{ potenciaReactivaNodo }}
          </div>
        </div>
        <div class="rounded-xl bg-dm-surface-1/60 p-3">
          <span
            class="text-[11px] font-semibold text-dm-text-muted"
            title="cos φ recompuesto a partir de la potencia activa y reactiva sumadas de todos los dispositivos del nodo. No es el Factor de Potencia de ningún equipo individual, no incluye distorsión armónica y no aplica a la penalización tarifaria por reactiva (esa se evalúa por dispositivo)."
          >
            cos φ agregado ⓘ
          </span>
          <div class="mt-1 flex items-baseline justify-between gap-1">
            <span data-test="kpi-cos-phi-agregado" class="text-lg font-extrabold text-dm-text-0">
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
    </template>

    <!-- Banner superior de KPIs Trifásicos: Potencia Activa 3Φ (Pot III) y Factor de Potencia -->
    <div v-else class="mb-3.5 grid grid-cols-2 gap-2.5 sm:gap-3">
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
              'bg-dm-danger/15 text-dm-danger': penalizaReactiva,
              'bg-dm-fase-r/20 text-[#d97706]': estadoFp === 'critico' && !penalizaReactiva,
            }"
            :title="
              estadoFp === 'critico' && !penalizaReactiva
                ? 'FP crítico: el backend no confirmó un cargo tarifario para esta lectura (categoría exenta o sin veredicto de compensación aún)'
                : undefined
            "
          >
            {{
              estadoFp === 'optimo'
                ? 'ÓPTIMO'
                : estadoFp === 'advertencia'
                  ? 'ALERTA'
                  : penalizaReactiva
                    ? 'PENALIZA'
                    : 'FP CRÍTICO'
            }}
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
        <div
          v-if="esEstimacionSimetricaFp"
          data-test="kpi-fp-bruto-subtitulo"
          class="mt-1.5 flex items-center justify-between border-t border-dm-text-0/10 pt-1 text-[10px] text-dm-text-muted"
        >
          <span>Medición bruta:</span>
          <span class="font-mono font-medium text-dm-text-0/75">{{ factorPotenciaBruto }}</span>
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

    <PhaseReadingsTable
      v-if="modo !== 'nodo'"
      :instantanea="instantanea ?? null"
      :fases-con-ti="fasesConTi"
    />
  </section>
</template>

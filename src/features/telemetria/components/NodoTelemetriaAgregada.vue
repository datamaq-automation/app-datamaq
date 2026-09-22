<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

import type { NodoResumen } from '@/core/types/plantaUnifilar'
import { clasificarFactorPotencia } from '@/features/telemetria/dominio/calidadEnergia'
import { logInfo } from '@/shared/utils/logger'
import {
  esObsoleto,
  formatearAmperaje,
  formatearEdadRelativa,
  formatearFactorPotencia,
  formatearFecha,
  formatearPotencia,
  formatearPotenciaAparente,
  formatearPotenciaReactiva,
  formatearTension,
} from '@/shared/utils/format'
import type { CompensacionHistorica } from '@/core/types/plantaUnifilar'
import { EDAD_LECTURA_OBSOLETA_MS, EDAD_LECTURA_TICK_MS } from '@/shared/config/constants'
import { useVoltageScaling } from '@/shared/composables/useVoltageScaling'

const props = defineProps<{
  nombreNodo?: string
  resumenNodo?: NodoResumen | null
  cargandoNodo?: boolean
  errorNodo?: string | null
}>()

const now = ref(new Date())
let timerId: ReturnType<typeof setInterval> | null = null

watch(
  () => ({
    nivel: props.resumenNodo?.nivel_tension,
    nominal: props.resumenNodo?.tension_nominal_fase_V,
    voltajes: props.resumenNodo?.agregado_por_fase,
  }),
  (newVal) => {
    if (newVal.nominal) {
      const voltajePromedio =
        ((newVal.voltajes?.fase_r?.voltage_V ?? 0) +
          (newVal.voltajes?.fase_s?.voltage_V ?? 0) +
          (newVal.voltajes?.fase_t?.voltage_V ?? 0)) /
        3
      const esAnomaliaEscala = newVal.nivel === 'MT' && voltajePromedio < 1000 // MT nominal pero voltajes BT (<1000V)

      if (esAnomaliaEscala) {
        logInfo('⚠️ nodo_telemetria:ANOMALIA_ESCALA_DATOS', {
          nodo_id: props.resumenNodo?.nodo_id,
          nivel_reportado: newVal.nivel,
          tension_nominal_fase_V: newVal.nominal,
          voltajes_medidos_promedio: Math.round(voltajePromedio * 10) / 10,
          PROBLEMA:
            'Backend reporta MT (nominal en kV) pero voltajes medidos en V. ¿Factor de escala faltante?',
          rango_esperado_para_nominal: `${Math.round(newVal.nominal * 0.9 * 10) / 10}–${Math.round(newVal.nominal * 1.1 * 10) / 10}V`,
        })
      } else {
        logInfo('✅ nodo_telemetria:escala_voltaje_OK', {
          nodo_id: props.resumenNodo?.nodo_id,
          nivel_tension: newVal.nivel,
          tension_nominal_fase_V: newVal.nominal,
          voltaje_promedio: Math.round(voltajePromedio * 10) / 10,
          rango_esperado_min: Math.round(newVal.nominal * 0.9 * 10) / 10,
          rango_esperado_max: Math.round(newVal.nominal * 1.1 * 10) / 10,
        })
      }
    } else if (newVal.voltajes) {
      logInfo('⚠️ nodo_telemetria:FALTA_METADATOS', {
        nodo_id: props.resumenNodo?.nodo_id,
        voltaje_r: newVal.voltajes?.fase_r?.voltage_V,
        voltaje_s: newVal.voltajes?.fase_s?.voltage_V,
        voltaje_t: newVal.voltajes?.fase_t?.voltage_V,
        PROBLEMA: 'Backend no envía nivel_tension ni tension_nominal_fase_V',
      })
    }
  },
)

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

const potenciaActivaNodo = computed(() =>
  formatearPotencia(props.resumenNodo?.potencia_activa_total_w ?? null),
)

const potenciaReactivaNodo = computed(() =>
  formatearPotenciaReactiva(props.resumenNodo?.potencia_reactiva_total_var ?? null),
)

const potenciaAparenteNodo = computed(() =>
  formatearPotenciaAparente(props.resumenNodo?.potencia_aparente_total_va ?? null),
)

const cosPhiAgregadoTexto = computed(() =>
  formatearFactorPotencia(props.resumenNodo?.factor_desplazamiento_total ?? null),
)

const estadoCosPhiNodo = computed(() =>
  clasificarFactorPotencia(props.resumenNodo?.factor_desplazamiento_total ?? null),
)

const edadTexto = computed(() =>
  formatearEdadRelativa(props.resumenNodo?.registrado_en ?? null, now.value),
)

const obsoleto = computed(() =>
  esObsoleto(props.resumenNodo?.registrado_en ?? null, now.value, EDAD_LECTURA_OBSOLETA_MS),
)

const fechaLectura = computed(() => formatearFecha(props.resumenNodo?.registrado_en ?? null))

const cantidadDispositivosNodo = computed(() => props.resumenNodo?.dispositivos_ids.length ?? 0)
const dispositivosSinDatoNodo = computed(() => props.resumenNodo?.dispositivos_sin_dato.length ?? 0)

const tieneAgregadoPorFase = computed(() => !!props.resumenNodo?.agregado_por_fase)

// Helper para formatear una fila de fase
function formatearFila(
  fase:
    | {
        voltage_V: number | null
        current_A: number | null
        net_active_power_W: number | null
        net_reactive_power_VAR: number | null
        net_apparent_power_VA: number | null
        power_factor: number | null
      }
    | undefined,
) {
  return {
    voltaje: formatearTension(fase?.voltage_V ?? null),
    corriente: formatearAmperaje(fase?.current_A ?? null),
    potenciaActiva: formatearPotencia(fase?.net_active_power_W ?? null),
    potenciaReactiva: formatearPotenciaReactiva(fase?.net_reactive_power_VAR ?? null),
    potenciaAparente: formatearPotenciaAparente(fase?.net_apparent_power_VA ?? null),
    factorPotencia: formatearFactorPotencia(fase?.power_factor ?? null),
  }
}

const faseRFormato = computed(() => formatearFila(props.resumenNodo?.agregado_por_fase?.fase_r))
const faseSFormato = computed(() => formatearFila(props.resumenNodo?.agregado_por_fase?.fase_s))
const faseTFormato = computed(() => formatearFila(props.resumenNodo?.agregado_por_fase?.fase_t))

const tieneCompensacion = computed(() => !!props.resumenNodo?.compensacion_historica)
const compensacion = computed(
  (): CompensacionHistorica | null => props.resumenNodo?.compensacion_historica ?? null,
)

const bancoFormateo = computed(() => {
  const banco = compensacion.value?.banco_recomendado
  if (!banco) return null
  return `${banco.potencia_kvar.toFixed(2)} kVAR @ ${(banco.tension_instalacion_v / 1000).toFixed(1)} kV`
})

const qPromedioFormateo = computed(() =>
  compensacion.value?.potencia_reactiva_promedio_kvar != null
    ? `${compensacion.value.potencia_reactiva_promedio_kvar.toFixed(2)} kVAR`
    : '—',
)

const qMaximoFormateo = computed(() =>
  compensacion.value?.potencia_reactiva_max_kvar != null
    ? `${compensacion.value.potencia_reactiva_max_kvar.toFixed(2)} kVAR`
    : '—',
)

const fpPromedioFormateo = computed(() =>
  compensacion.value?.factor_potencia_promedio != null
    ? compensacion.value.factor_potencia_promedio.toFixed(3)
    : '—',
)

// Escalado dinámico según nivel y nominal del nodo agregado
const { minimo: voltajeMin, maximo: voltajeMax } = useVoltageScaling(
  props.resumenNodo?.nivel_tension,
  props.resumenNodo?.tension_nominal_fase_V,
)

const etiquetaNivelTension = computed(() => {
  const nivel = props.resumenNodo?.nivel_tension
  const nominal = props.resumenNodo?.tension_nominal_fase_V

  if (!nivel || !nominal) return null

  if (nivel === 'MT') {
    return `MT (${Math.round((nominal / 1000) * 10) / 10} kV)`
  }
  return `BT (${Math.round(nominal)} V)`
})

const rangoTensionFormato = computed(() => {
  if (!props.resumenNodo?.tension_nominal_fase_V) return null
  const min = Math.round(voltajeMin.value * 10) / 10
  const max = Math.round(voltajeMax.value * 10) / 10
  return `${min}–${max} V`
})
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

        <span
          v-if="etiquetaNivelTension"
          data-test="badge-nivel-tension-nodo"
          class="inline-flex items-center rounded-md bg-dm-primary/15 px-2 py-0.5 text-xs font-semibold text-dm-primary"
          :title="`Nivel de tensión del nodo agregado. Rango esperado: ${rangoTensionFormato}`"
        >
          ⚡ {{ etiquetaNivelTension }}
        </span>

        <span
          v-if="obsoleto"
          data-test="badge-obsoleto-nodo"
          class="inline-flex items-center rounded-md bg-dm-warning/15 px-2 py-0.5 text-xs font-semibold text-dm-warning"
          title="Lectura desactualizada (sin datos recientes en vivo)"
        >
          Obsoleto
        </span>

        <span
          data-test="edad-lectura-nodo"
          class="inline-flex items-center rounded-md bg-dm-surface-1/60 px-2 py-0.5 text-xs text-dm-text-muted"
          title="Tiempo transcurrido desde la última lectura agregada"
        >
          {{ edadTexto }}
        </span>

        <span
          data-test="fecha-lectura-nodo"
          class="inline-flex items-center gap-1.5 rounded-md bg-dm-surface-1/60 px-2 py-0.5 text-xs text-dm-text-muted"
          title="Fecha y hora de la última lectura registrada en el agregado"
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
        <span class="text-[11px] font-semibold text-dm-text-muted">cos φ agregado ⓘ</span>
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

    <!-- Tabla de fases agregadas (R, S, T) -->
    <div v-if="tieneAgregadoPorFase" class="mt-3.5 flex min-h-0 flex-1 flex-col overflow-hidden">
      <table class="w-full text-xs">
        <thead>
          <tr class="border-b border-dm-text-0/10">
            <th class="px-2 py-2 text-left font-semibold text-dm-text-muted">Fase</th>
            <th class="px-2 py-2 text-right font-semibold text-dm-text-muted">Tensión</th>
            <th class="px-2 py-2 text-right font-semibold text-dm-text-muted">Corriente</th>
            <th class="px-2 py-2 text-right font-semibold text-dm-text-muted">P Activa</th>
            <th class="px-2 py-2 text-right font-semibold text-dm-text-muted">Q Reactiva</th>
            <th class="px-2 py-2 text-right font-semibold text-dm-text-muted">S Aparente</th>
            <th class="px-2 py-2 text-right font-semibold text-dm-text-muted">FP</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-dm-text-0/5">
          <tr>
            <td class="px-2 py-2 font-semibold text-dm-fase-r">R</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseRFormato.voltaje }}</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseRFormato.corriente }}</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseRFormato.potenciaActiva }}</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseRFormato.potenciaReactiva }}</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseRFormato.potenciaAparente }}</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseRFormato.factorPotencia }}</td>
          </tr>
          <tr>
            <td class="px-2 py-2 font-semibold text-dm-fase-s">S</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseSFormato.voltaje }}</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseSFormato.corriente }}</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseSFormato.potenciaActiva }}</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseSFormato.potenciaReactiva }}</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseSFormato.potenciaAparente }}</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseSFormato.factorPotencia }}</td>
          </tr>
          <tr>
            <td class="px-2 py-2 font-semibold text-dm-fase-t">T</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseTFormato.voltaje }}</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseTFormato.corriente }}</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseTFormato.potenciaActiva }}</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseTFormato.potenciaReactiva }}</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseTFormato.potenciaAparente }}</td>
            <td class="px-2 py-2 text-right text-dm-text-0">{{ faseTFormato.factorPotencia }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Compensación Reactiva Histórica (MT / Total Planta) -->
    <div v-if="tieneCompensacion" class="mt-3.5 flex flex-col gap-2.5">
      <div class="rounded-xl border border-dm-warning/20 bg-dm-warning/5 p-3">
        <div class="mb-2.5 flex items-center justify-between">
          <span class="text-sm font-semibold text-dm-text-0">⚡ Compensación Reactiva</span>
          <span class="text-[11px] font-medium text-dm-text-muted"
            >Histórico {{ compensacion?.periodo_dias }} días</span
          >
        </div>

        <!-- Banco Recomendado (KPI principal) -->
        <div
          v-if="compensacion?.banco_recomendado"
          class="mb-2.5 rounded-lg border border-dm-success/30 bg-dm-success/10 p-2.5"
        >
          <span class="text-[11px] font-semibold text-dm-text-muted">Banco Recomendado</span>
          <div class="mt-1 text-lg font-extrabold text-dm-success">{{ bancoFormateo }}</div>
          <p class="mt-1.5 text-[10px] leading-relaxed text-dm-text-muted">
            {{ compensacion.banco_recomendado.justificacion }}
          </p>
        </div>

        <!-- Parámetros del Histórico (tabla resumida) -->
        <div class="grid grid-cols-3 gap-2">
          <div class="rounded-lg bg-dm-surface-1/60 p-2">
            <span class="text-[10px] font-semibold text-dm-text-muted">Q Promedio</span>
            <div class="mt-0.5 text-xs font-extrabold text-dm-text-0">{{ qPromedioFormateo }}</div>
          </div>
          <div class="rounded-lg bg-dm-surface-1/60 p-2">
            <span class="text-[10px] font-semibold text-dm-text-muted">Q Máximo</span>
            <div class="mt-0.5 text-xs font-extrabold text-dm-text-0">{{ qMaximoFormateo }}</div>
          </div>
          <div class="rounded-lg bg-dm-surface-1/60 p-2">
            <span class="text-[10px] font-semibold text-dm-text-muted">FP Promedio</span>
            <div class="mt-0.5 text-xs font-extrabold text-dm-text-0">{{ fpPromedioFormateo }}</div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

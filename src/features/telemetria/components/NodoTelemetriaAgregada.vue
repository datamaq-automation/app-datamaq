<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import type { NodoResumen } from '@/core/types/plantaUnifilar'
import SparklineTendencia from '@/features/telemetria/components/SparklineTendencia.vue'
import { clasificarFactorPotencia } from '@/features/telemetria/dominio/calidadEnergia'
import {
  esMagnitudLinea,
  etiquetasTension,
  resolverNominalAplicable,
} from '@/features/telemetria/dominio/tensionCanonica'
import {
  formatearAmperaje,
  formatearFactorPotencia,
  formatearPotencia,
  formatearPotenciaAparente,
  formatearPotenciaReactiva,
  formatearTension,
} from '@/shared/utils/format'
import type { CompensacionHistorica } from '@/core/types/plantaUnifilar'
import SeccionPlegable from '@/shared/ui/SeccionPlegable.vue'
import { useVoltageScaling } from '@/shared/composables/useVoltageScaling'

const props = defineProps<{
  nombreNodo?: string
  resumenNodo?: NodoResumen | null
  cargandoNodo?: boolean
  errorNodo?: string | null
  historialPotencia?: number[]
  historialCosPhi?: number[]
  /** Si el detalle por fase arranca abierto (usePlegadoRecordado). */
  detalleAbierto?: boolean
}>()

const bufferPotenciaNodo = ref<number[]>([])
const bufferCosPhiNodo = ref<number[]>([])

watch(
  () => props.resumenNodo,
  (resumen) => {
    if (!resumen) return
    if (resumen.potencia_activa_total_w !== null && resumen.potencia_activa_total_w !== undefined) {
      bufferPotenciaNodo.value = [
        ...bufferPotenciaNodo.value.slice(-19),
        resumen.potencia_activa_total_w,
      ]
    }
    if (
      resumen.factor_desplazamiento_total !== null &&
      resumen.factor_desplazamiento_total !== undefined
    ) {
      bufferCosPhiNodo.value = [
        ...bufferCosPhiNodo.value.slice(-19),
        resumen.factor_desplazamiento_total,
      ]
    }
  },
  { immediate: true },
)

const historialPotenciaNodo = computed(() =>
  props.historialPotencia && props.historialPotencia.length > 0
    ? props.historialPotencia
    : bufferPotenciaNodo.value,
)

const historialCosPhiNodo = computed(() =>
  props.historialCosPhi && props.historialCosPhi.length > 0
    ? props.historialCosPhi
    : bufferCosPhiNodo.value,
)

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

// Magnitud canónica: LINEA → tensiones compuestas (V_RS/V_ST/V_TR) contra tension_nominal_V;
// FASE o ausente (backends anteriores) → fase-neutro contra tension_nominal_fase_V.
const magnitudCanonica = computed(() => props.resumenNodo?.magnitud_tension_canonica ?? null)
const esLineaNodo = computed(() => esMagnitudLinea(magnitudCanonica.value))
const nominalAplicableNodo = computed(() =>
  resolverNominalAplicable(
    magnitudCanonica.value,
    props.resumenNodo?.tension_nominal_V,
    props.resumenNodo?.tension_nominal_fase_V,
  ),
)

// Escalado dinámico según el nominal aplicable del nodo agregado
const { minimo: voltajeMin, maximo: voltajeMax } = useVoltageScaling(nominalAplicableNodo)

const etiquetaNivelTension = computed(() => {
  const nivel = props.resumenNodo?.nivel_tension
  const nominal = nominalAplicableNodo.value

  if (!nivel || !nominal) return null

  if (nivel === 'MT') {
    return `MT (${Math.round((nominal / 1000) * 10) / 10} kV)`
  }
  return `BT (${Math.round(nominal)} V)`
})

const rangoTensionFormato = computed(() => {
  if (!nominalAplicableNodo.value) return null
  const min = Math.round(voltajeMin.value * 10) / 10
  const max = Math.round(voltajeMax.value * 10) / 10
  return `${min}–${max} V`
})

// Etiquetas de fila según magnitud canónica: R-S/S-T/T-R en LINEA; R/S/T en caso contrario.
const etiquetasFilaNodo = computed(() => etiquetasTension(magnitudCanonica.value))

// En LINEA la tensión de cada fila es la compuesta; en caso contrario, fase-neutro.
const tensionFilaR = computed(() =>
  esLineaNodo.value
    ? formatearTension(props.resumenNodo?.agregado_por_fase?.tension_linea_rs_V ?? null)
    : faseRFormato.value.voltaje,
)
const tensionFilaS = computed(() =>
  esLineaNodo.value
    ? formatearTension(props.resumenNodo?.agregado_por_fase?.tension_linea_st_V ?? null)
    : faseSFormato.value.voltaje,
)
const tensionFilaT = computed(() =>
  esLineaNodo.value
    ? formatearTension(props.resumenNodo?.agregado_por_fase?.tension_linea_tr_V ?? null)
    : faseTFormato.value.voltaje,
)
</script>

<template>
  <section class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 sm:p-5">
    <h2 class="sr-only">
      Última lectura de <span data-test="nombre-nodo">{{ nombreNodo }}</span>
    </h2>

    <div
      v-if="errorNodo"
      data-test="error-resumen-nodo"
      role="alert"
      class="mb-3 rounded-lg border border-dm-danger/30 bg-dm-danger/10 px-3 py-2 text-xs text-dm-danger"
    >
      {{ errorNodo }}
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
      {{ dispositivosSinDatoNodo }} de {{ cantidadDispositivosNodo }} dispositivos de este nodo no
      reportaron dato reciente — el agregado no los incluye mientras tanto.
    </p>

    <!-- Alerta de Sobrecompensación Reactiva Sostenida (Régimen Capacitivo) -->
    <div
      v-if="compensacion?.sobrecompensacion_sostenida"
      data-test="alerta-sobrecompensacion"
      class="mb-3 rounded-lg border border-dm-warning/30 bg-dm-warning/10 p-2.5"
      role="alert"
    >
      <div class="flex items-center gap-1.5 text-xs font-semibold text-dm-warning">
        <span>Sobrecompensación Reactiva Sostenida (Régimen Capacitivo)</span>
      </div>
      <p class="mt-1.5 text-[11px] leading-relaxed text-dm-text-muted">
        Banco de capacitores sobredimensionado o con pasos encendidos en vacío.
      </p>
    </div>

    <div class="flex flex-wrap gap-x-8 gap-y-3">
      <div>
        <span class="text-xs text-dm-text-muted">Potencia activa</span>
        <div class="flex flex-wrap items-baseline gap-2">
          <span
            data-test="kpi-potencia-activa-nodo"
            class="font-mono text-3xl font-bold tracking-tight tabular-nums text-dm-text-0"
            >{{ potenciaActivaNodo }}</span
          >
          <SparklineTendencia
            v-if="historialPotenciaNodo.length > 1"
            :valores="historialPotenciaNodo"
            etiqueta="Tendencia de la potencia activa"
            class="text-dm-text-muted"
            data-test="sparkline-potencia-nodo"
          />
        </div>
      </div>
      <div>
        <span class="text-xs text-dm-text-muted">cos φ agregado</span>
        <div class="flex flex-wrap items-baseline gap-2">
          <span
            data-test="kpi-cos-phi-agregado"
            class="font-mono text-3xl font-bold tracking-tight tabular-nums text-dm-text-0"
            >{{ cosPhiAgregadoTexto }}</span
          >
          <SparklineTendencia
            v-if="historialCosPhiNodo.length > 1"
            :valores="historialCosPhiNodo"
            etiqueta="Tendencia del cos φ"
            class="text-dm-text-muted"
            data-test="sparkline-cosphi-nodo"
          />
          <span
            v-if="estadoCosPhiNodo !== 'vacio'"
            class="rounded px-1.5 py-0.5 text-[10px] font-bold"
            :class="{
              'bg-dm-success/15 text-dm-success': estadoCosPhiNodo === 'optimo',
              'bg-dm-warning/15 text-dm-warning': estadoCosPhiNodo === 'advertencia',
              'bg-dm-danger/15 text-dm-danger': estadoCosPhiNodo === 'critico',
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

    <SeccionPlegable
      class="mt-2"
      titulo="Detalle por fase"
      clave="fases-planta"
      :abierto-por-defecto="detalleAbierto ?? false"
    >
      <dl class="mb-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <div>
          <dt class="text-xs text-dm-text-muted">Reactiva total</dt>
          <dd
            data-test="kpi-potencia-reactiva-nodo"
            class="font-mono font-bold tabular-nums text-dm-text-0"
          >
            {{ potenciaReactivaNodo }}
          </dd>
        </div>
        <div>
          <dt class="text-xs text-dm-text-muted">Aparente</dt>
          <dd
            data-test="kpi-potencia-aparente-nodo"
            class="font-mono font-bold tabular-nums text-dm-text-0"
          >
            {{ potenciaAparenteNodo }}
          </dd>
        </div>
        <div>
          <dt class="text-xs text-dm-text-muted">Equipos sumados</dt>
          <dd
            data-test="badge-cantidad-dispositivos"
            class="font-mono font-bold tabular-nums text-dm-text-0"
          >
            {{
              `${cantidadDispositivosNodo} dispositivo${cantidadDispositivosNodo === 1 ? '' : 's'}`
            }}
          </dd>
        </div>
        <div v-if="etiquetaNivelTension" :title="`Rango esperado: ${rangoTensionFormato}`">
          <dt class="text-xs text-dm-text-muted">Nivel de tensión</dt>
          <dd
            data-test="badge-nivel-tension-nodo"
            class="font-mono font-bold tabular-nums text-dm-text-0"
          >
            {{ etiquetaNivelTension }}
          </dd>
        </div>
      </dl>
      <div
        v-if="tieneAgregadoPorFase"
        class="overflow-x-auto"
        tabindex="0"
        role="region"
        aria-label="Mediciones por fase"
      >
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
              <td data-test="nodo-fase-r" class="px-2 py-2 font-semibold text-dm-fase-r">
                {{ etiquetasFilaNodo[0] }}
              </td>
              <td
                data-test="nodo-fase-r-tension"
                class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums"
              >
                {{ tensionFilaR }}
              </td>
              <td class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums">
                {{ faseRFormato.corriente }}
              </td>
              <td class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums">
                {{ faseRFormato.potenciaActiva }}
              </td>
              <td class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums">
                {{ faseRFormato.potenciaReactiva }}
              </td>
              <td class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums">
                {{ faseRFormato.potenciaAparente }}
              </td>
              <td class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums">
                {{ faseRFormato.factorPotencia }}
              </td>
            </tr>
            <tr>
              <td data-test="nodo-fase-s" class="px-2 py-2 font-semibold text-dm-fase-s">
                {{ etiquetasFilaNodo[1] }}
              </td>
              <td
                data-test="nodo-fase-s-tension"
                class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums"
              >
                {{ tensionFilaS }}
              </td>
              <td class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums">
                {{ faseSFormato.corriente }}
              </td>
              <td class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums">
                {{ faseSFormato.potenciaActiva }}
              </td>
              <td class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums">
                {{ faseSFormato.potenciaReactiva }}
              </td>
              <td class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums">
                {{ faseSFormato.potenciaAparente }}
              </td>
              <td class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums">
                {{ faseSFormato.factorPotencia }}
              </td>
            </tr>
            <tr>
              <td data-test="nodo-fase-t" class="px-2 py-2 font-semibold text-dm-fase-t">
                {{ etiquetasFilaNodo[2] }}
              </td>
              <td
                data-test="nodo-fase-t-tension"
                class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums"
              >
                {{ tensionFilaT }}
              </td>
              <td class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums">
                {{ faseTFormato.corriente }}
              </td>
              <td class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums">
                {{ faseTFormato.potenciaActiva }}
              </td>
              <td class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums">
                {{ faseTFormato.potenciaReactiva }}
              </td>
              <td class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums">
                {{ faseTFormato.potenciaAparente }}
              </td>
              <td class="px-2 py-2 text-right text-dm-text-0 font-mono tabular-nums">
                {{ faseTFormato.factorPotencia }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="tieneCompensacion" class="mt-4">
        <h3 class="mb-2 text-sm font-semibold text-dm-text-0">
          Compensación reactiva · Histórico {{ compensacion?.periodo_dias }} días
        </h3>
        <div
          v-if="!compensacion?.sobrecompensacion_sostenida && compensacion?.banco_recomendado"
          data-test="banco-recomendado"
          class="mb-2"
        >
          <span class="text-xs text-dm-text-muted">Banco Recomendado</span>
          <div class="text-lg font-bold text-dm-text-0">{{ bancoFormateo }}</div>
          <p class="text-xs text-dm-text-muted">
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
    </SeccionPlegable>
  </section>
</template>

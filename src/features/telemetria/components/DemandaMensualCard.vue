<script setup lang="ts">
import { computed } from 'vue'

import { evaluarEstadoDemanda } from '@/features/telemetria/dominio/demandaPotencia'

const props = withDefaults(
  defineProps<{
    potenciaContratadaPuntaKw?: number | null
    potenciaContratadaFueraPuntaKw?: number | null
    potenciaAdquiridaPuntaEnCursoKw?: number | null
    potenciaAdquiridaFueraPuntaEnCursoKw?: number | null
    ultimaPotenciaAdquiridaPuntaKw?: number | null
    ultimaPotenciaAdquiridaFueraPuntaKw?: number | null
    cargando?: boolean
  }>(),
  {
    potenciaContratadaPuntaKw: null,
    potenciaContratadaFueraPuntaKw: null,
    potenciaAdquiridaPuntaEnCursoKw: null,
    potenciaAdquiridaFueraPuntaEnCursoKw: null,
    ultimaPotenciaAdquiridaPuntaKw: null,
    ultimaPotenciaAdquiridaFueraPuntaKw: null,
    cargando: false,
  },
)

const tieneConfiguracionDemanda = computed(
  () =>
    (props.potenciaContratadaPuntaKw != null && props.potenciaContratadaPuntaKw > 0) ||
    (props.potenciaContratadaFueraPuntaKw != null && props.potenciaContratadaFueraPuntaKw > 0) ||
    props.potenciaAdquiridaPuntaEnCursoKw != null ||
    props.potenciaAdquiridaFueraPuntaEnCursoKw != null,
)

const evaluacionPunta = computed(() =>
  evaluarEstadoDemanda(props.potenciaContratadaPuntaKw, props.potenciaAdquiridaPuntaEnCursoKw),
)

const evaluacionFueraPunta = computed(() =>
  evaluarEstadoDemanda(
    props.potenciaContratadaFueraPuntaKw,
    props.potenciaAdquiridaFueraPuntaEnCursoKw,
  ),
)

function formatearKw(valor: number | null | undefined): string {
  if (valor == null || !Number.isFinite(valor)) return '—'
  return `${valor.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} kW`
}
</script>

<template>
  <div
    data-test="tarjeta-demanda-mensual"
    class="rounded-xl border border-dm-text-0/10 bg-dm-surface-0/60 p-3 sm:p-4 transition-all"
    :class="{ 'opacity-50 pointer-events-none': cargando }"
  >
    <!-- Encabezado de la tarjeta -->
    <div
      class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-dm-text-0/5 pb-2.5"
    >
      <div class="flex items-center gap-2">
        <span class="text-base" aria-hidden="true">⏱️</span>
        <div>
          <h3 class="text-xs sm:text-sm font-semibold text-dm-text-0">
            Control de Demanda Cuarto-Horaria
          </h3>
          <p class="text-[11px] text-dm-text-muted">
            Máximos en bloques de 15 min acumulados en el período de facturación en curso
          </p>
        </div>
      </div>
      <span
        class="inline-flex items-center gap-1 rounded-md bg-dm-surface-1 px-2 py-0.5 text-[10px] font-medium text-dm-text-muted"
        title="La facturación comercial se liquida sobre promedios cuarto-horarios según normas de distribución eléctrica"
      >
        <span class="text-xs" aria-hidden="true">ℹ️</span>
        <span>Base 15 min</span>
      </span>
    </div>

    <!-- Estado sin configuración de potencia contratada -->
    <div
      v-if="!tieneConfiguracionDemanda"
      data-test="estado-sin-contratada"
      class="flex flex-col items-center justify-center rounded-lg border border-dashed border-dm-text-0/15 py-6 px-4 text-center"
    >
      <span class="text-2xl mb-1.5" aria-hidden="true">📋</span>
      <p class="text-xs font-semibold text-dm-text-0">Sin potencia contratada declarada</p>
      <p class="mt-1 text-[11px] text-dm-text-muted max-w-sm">
        No se registran límites convenidos en el contrato de suministro para este nodo ni facturas
        con potencias declaradas.
      </p>
    </div>

    <!-- Desglose por franjas Punta y Fuera de Punta -->
    <div v-else class="grid grid-cols-1 gap-3 md:grid-cols-2">
      <!-- 1. Franja Horas Punta -->
      <div
        data-test="franja-punta"
        class="flex flex-col justify-between rounded-lg border border-dm-text-0/10 bg-dm-surface-1/40 p-3"
      >
        <div>
          <div class="flex items-center justify-between gap-2 mb-2">
            <span class="text-xs font-bold text-dm-warning flex items-center gap-1">
              <span>⚡</span> Horas Punta (18 a 23h)
            </span>
            <!-- Alerta de exceso / estado -->
            <span
              v-if="evaluacionPunta.estado === 'exceso'"
              data-test="alerta-exceso-punta"
              class="inline-flex items-center gap-1 rounded border border-red-500/30 bg-red-500/15 px-1.5 py-0.5 text-[10px] font-bold text-red-400"
            >
              ⚠️ Exceso (+{{ evaluacionPunta.excesoKw }} kW)
            </span>
            <span
              v-else-if="evaluacionPunta.estado === 'advertencia'"
              class="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-400"
            >
              ⚡ {{ evaluacionPunta.porcentajeUso }}% del límite
            </span>
            <span
              v-else-if="evaluacionPunta.estado === 'normal'"
              class="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400"
            >
              ✓ {{ evaluacionPunta.porcentajeUso }}%
            </span>
          </div>

          <!-- Tríada de métricas -->
          <div class="grid grid-cols-3 gap-2 py-1 text-center">
            <div class="rounded bg-dm-surface-0/60 p-2">
              <span class="block text-[10px] font-medium text-dm-text-muted">Contratada</span>
              <span data-test="contratada-punta" class="text-xs font-bold text-dm-text-0">
                {{ formatearKw(potenciaContratadaPuntaKw) }}
              </span>
            </div>
            <div class="rounded bg-dm-surface-0/60 p-2">
              <span class="block text-[10px] font-medium text-dm-text-muted">En Curso (15m)</span>
              <span
                data-test="adquirida-punta"
                class="text-xs font-extrabold"
                :class="evaluacionPunta.estado === 'exceso' ? 'text-red-400' : 'text-dm-text-0'"
              >
                {{ formatearKw(potenciaAdquiridaPuntaEnCursoKw) }}
              </span>
            </div>
            <div class="rounded bg-dm-surface-0/60 p-2">
              <span class="block text-[10px] font-medium text-dm-text-muted">Últ. Facturada</span>
              <span data-test="ultima-adquirida-punta" class="text-xs font-bold text-dm-text-muted">
                {{ formatearKw(ultimaPotenciaAdquiridaPuntaKw) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Barra de progreso -->
        <div v-if="evaluacionPunta.porcentajeUso !== null" class="mt-2.5">
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-dm-surface-0">
            <div
              class="h-full transition-all duration-300"
              :class="{
                'bg-red-500': evaluacionPunta.estado === 'exceso',
                'bg-amber-500': evaluacionPunta.estado === 'advertencia',
                'bg-emerald-500': evaluacionPunta.estado === 'normal',
              }"
              :style="{ width: `${Math.min(evaluacionPunta.porcentajeUso, 100)}%` }"
            ></div>
          </div>
        </div>
      </div>

      <!-- 2. Franja Fuera de Punta -->
      <div
        data-test="franja-fuera-punta"
        class="flex flex-col justify-between rounded-lg border border-dm-text-0/10 bg-dm-surface-1/40 p-3"
      >
        <div>
          <div class="flex items-center justify-between gap-2 mb-2">
            <span class="text-xs font-bold text-dm-text-muted flex items-center gap-1">
              <span>🌙</span> Fuera de Punta (Resto)
            </span>
            <!-- Alerta de exceso / estado -->
            <span
              v-if="evaluacionFueraPunta.estado === 'exceso'"
              data-test="alerta-exceso-fuera-punta"
              class="inline-flex items-center gap-1 rounded border border-red-500/30 bg-red-500/15 px-1.5 py-0.5 text-[10px] font-bold text-red-400"
            >
              ⚠️ Exceso (+{{ evaluacionFueraPunta.excesoKw }} kW)
            </span>
            <span
              v-else-if="evaluacionFueraPunta.estado === 'advertencia'"
              class="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-400"
            >
              ⚡ {{ evaluacionFueraPunta.porcentajeUso }}% del límite
            </span>
            <span
              v-else-if="evaluacionFueraPunta.estado === 'normal'"
              class="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-400"
            >
              ✓ {{ evaluacionFueraPunta.porcentajeUso }}%
            </span>
          </div>

          <!-- Tríada de métricas -->
          <div class="grid grid-cols-3 gap-2 py-1 text-center">
            <div class="rounded bg-dm-surface-0/60 p-2">
              <span class="block text-[10px] font-medium text-dm-text-muted">Contratada</span>
              <span data-test="contratada-fuera-punta" class="text-xs font-bold text-dm-text-0">
                {{ formatearKw(potenciaContratadaFueraPuntaKw) }}
              </span>
            </div>
            <div class="rounded bg-dm-surface-0/60 p-2">
              <span class="block text-[10px] font-medium text-dm-text-muted">En Curso (15m)</span>
              <span
                data-test="adquirida-fuera-punta"
                class="text-xs font-extrabold"
                :class="
                  evaluacionFueraPunta.estado === 'exceso' ? 'text-red-400' : 'text-dm-text-0'
                "
              >
                {{ formatearKw(potenciaAdquiridaFueraPuntaEnCursoKw) }}
              </span>
            </div>
            <div class="rounded bg-dm-surface-0/60 p-2">
              <span class="block text-[10px] font-medium text-dm-text-muted">Últ. Facturada</span>
              <span
                data-test="ultima-adquirida-fuera-punta"
                class="text-xs font-bold text-dm-text-muted"
              >
                {{ formatearKw(ultimaPotenciaAdquiridaFueraPuntaKw) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Barra de progreso -->
        <div v-if="evaluacionFueraPunta.porcentajeUso !== null" class="mt-2.5">
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-dm-surface-0">
            <div
              class="h-full transition-all duration-300"
              :class="{
                'bg-red-500': evaluacionFueraPunta.estado === 'exceso',
                'bg-amber-500': evaluacionFueraPunta.estado === 'advertencia',
                'bg-emerald-500': evaluacionFueraPunta.estado === 'normal',
              }"
              :style="{ width: `${Math.min(evaluacionFueraPunta.porcentajeUso, 100)}%` }"
            ></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import AlertsPanel from '@/features/telemetria/components/AlertsPanel.vue'
import DeviceSelector from '@/features/telemetria/components/DeviceSelector.vue'
import EnergyChart from '@/features/telemetria/components/EnergyChart.vue'
import LatestReadingCard from '@/features/telemetria/components/LatestReadingCard.vue'
import NormativeCriteriaModal from '@/features/telemetria/components/NormativeCriteriaModal.vue'
import PowerChart from '@/features/telemetria/components/PowerChart.vue'
import PowerHistogramChart from '@/features/telemetria/components/PowerHistogramChart.vue'
import VoltageGaugesCard from '@/features/telemetria/components/VoltageGaugesCard.vue'
import { useTelemetryDashboard } from '@/features/telemetria/composables/useTelemetryDashboard'
import BaseCard from '@/shared/ui/BaseCard.vue'
import { formatearMonedaARS } from '@/shared/utils/format'
import { logInfo } from '@/shared/utils/logger'

const {
  dispositivos,
  telemetria,
  alertas,
  seleccionarDispositivo,
  reconectar,
  recargarTelemetria,
} = useTelemetryDashboard()

const rangoPotencia = ref(24)
const rangoEnergia = ref<'30d' | '12m'>('30d')
const mostrarNormativas = ref(false)

const analiticaActiva = computed(
  () => telemetria.ultima?.analitica ?? telemetria.ultima?.instantanea?.analitica ?? null,
)

const tituloPotencia = computed(() => {
  if (rangoPotencia.value === 0.25) return 'Potencia activa (últimos 15 minutos)'
  if (rangoPotencia.value === 2) return 'Potencia activa (últimas 2 horas)'
  if (rangoPotencia.value === 168) return 'Potencia activa (últimos 7 días)'
  return 'Potencia activa (últimas 24 horas)'
})

const tituloEnergia = computed(() => {
  if (rangoEnergia.value === '12m') return 'Energía activa (últimos 12 meses)'
  return 'Energía activa (últimos 30 días)'
})

async function alCambiarRangoPotencia(horas: number): Promise<void> {
  logInfo('dashboard:cambio_rango_potencia', {
    deviceId: dispositivos.seleccionadoId,
    rangoAnterior: rangoPotencia.value,
    nuevoRango: horas,
  })
  rangoPotencia.value = horas
  if (dispositivos.seleccionadoId) {
    await telemetria.cargarInstantaneas(dispositivos.seleccionadoId, horas)
  }
}

async function alCambiarRangoEnergia(rango: '30d' | '12m', dias: number): Promise<void> {
  rangoEnergia.value = rango
  if (dispositivos.seleccionadoId) {
    const granularidad = rango === '12m' ? 'month' : 'day'
    await telemetria.cargarEnergiasAgregadas(dispositivos.seleccionadoId, granularidad, dias)
  }
}

async function resolverAlerta(id: number): Promise<void> {
  await alertas.resolver(id)
}
</script>

<template>
  <div class="p-3 sm:p-4">
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <span
        data-test="estado-conexion"
        class="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium transition-colors"
        :class="{
          'bg-dm-success/15 text-dm-success': telemetria.estadoConexion === 'conectado',
          'bg-dm-warning/15 text-dm-warning': telemetria.estadoConexion === 'conectando',
          'bg-dm-danger/15 text-dm-danger': telemetria.estadoConexion === 'desconectado',
        }"
      >
        <span class="relative flex h-2 w-2">
          <span
            v-if="telemetria.estadoConexion === 'conectado'"
            class="absolute inline-flex h-full w-full animate-ping rounded-full bg-dm-success opacity-75"
          />
          <span
            class="relative inline-flex h-2 w-2 rounded-full"
            :class="{
              'bg-dm-success': telemetria.estadoConexion === 'conectado',
              'bg-dm-warning animate-pulse': telemetria.estadoConexion === 'conectando',
              'bg-dm-danger': telemetria.estadoConexion === 'desconectado',
            }"
          />
        </span>
        {{
          telemetria.estadoConexion === 'conectado'
            ? 'En vivo'
            : telemetria.estadoConexion === 'conectando'
              ? 'Conectando...'
              : 'Desconectado'
        }}
      </span>

      <!-- Botón de Reconexión Manual cuando está desconectado -->
      <button
        v-if="telemetria.estadoConexion === 'desconectado'"
        data-test="boton-reconectar"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border border-dm-primary/30 bg-dm-primary/10 px-2.5 py-1 text-xs font-semibold text-dm-primary transition-all duration-150 ease-out hover:bg-dm-primary/20 active:scale-95 cursor-pointer touch-manipulation"
        @click="reconectar"
      >
        <svg
          class="h-3.5 w-3.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
          />
        </svg>
        <span>Reconectar</span>
      </button>

      <!-- Botón de Normativas y Criterios Electrotécnicos -->
      <button
        data-test="btn-abrir-normativas"
        type="button"
        class="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-dm-text-0/15 bg-dm-surface-1/60 px-3 py-1 text-xs font-semibold text-dm-text-0 transition-all duration-150 ease-out hover:bg-dm-surface-2 hover:border-dm-text-0/30 active:scale-95 cursor-pointer shadow-sm touch-manipulation"
        @click="mostrarNormativas = true"
      >
        <span>📚</span>
        <span class="hidden sm:inline">Criterios Normativos</span>
        <span class="sm:hidden">Normativas</span>
      </button>
    </div>

    <!-- Banner de Auditoría Financiera / Penalización por Reactiva del Backend -->
    <div
      v-if="
        analiticaActiva?.requiere_compensacion && analiticaActiva.penalizacion_estimada_ars !== null
      "
      data-test="banner-penalizacion-reactiva"
      class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 sm:p-4 text-xs sm:text-sm text-amber-300"
    >
      <div class="flex items-center gap-2.5">
        <span class="text-base sm:text-lg">💰</span>
        <div>
          <span class="font-bold text-amber-200">Alerta de Penalización por Energía Reactiva:</span>
          <span class="ml-1 text-amber-100">
            Penalización estimada en factura mensual de
            <strong class="font-mono text-amber-200">
              {{ formatearMonedaARS(analiticaActiva.penalizacion_estimada_ars) }}
            </strong>
            / mes.
          </span>
          <span
            v-if="analiticaActiva.banco_sugerido_kvar !== null"
            class="block sm:inline sm:ml-1 text-[11px] text-amber-300/80"
          >
            (Banco de capacitores sugerido:
            {{ analiticaActiva.banco_sugerido_kvar.toFixed(2) }} kVAr).
          </span>
        </div>
      </div>
    </div>

    <p
      v-if="dispositivos.error"
      role="alert"
      class="mb-4 rounded-xl border border-dm-danger/30 bg-dm-danger/10 px-4 py-3 text-sm text-dm-danger"
    >
      {{ dispositivos.error }}
    </p>

    <!-- Banner de Error en Telemetría con Reintento -->
    <div
      v-if="telemetria.error"
      data-test="banner-error-telemetria"
      role="alert"
      class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dm-danger/30 bg-dm-danger/10 px-4 py-3 text-sm text-dm-danger"
    >
      <div class="flex items-center gap-2">
        <span aria-hidden="true">⚠️</span>
        <span>{{ telemetria.error }}</span>
      </div>
      <button
        data-test="btn-reintentar-telemetria"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border border-dm-danger/40 bg-dm-danger/20 px-3 py-1 text-xs font-semibold text-dm-danger transition-all duration-150 ease-out hover:bg-dm-danger/30 active:scale-95 cursor-pointer touch-manipulation"
        @click="recargarTelemetria()"
      >
        <svg
          class="h-3.5 w-3.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="2"
          aria-hidden="true"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
          />
        </svg>
        <span>Reintentar carga</span>
      </button>
    </div>

    <div class="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-3">
      <!-- 1. Selector de dispositivos -->
      <div data-test="contenedor-device-selector" class="order-1 lg:order-1">
        <BaseCard>
          <DeviceSelector
            :dispositivos="dispositivos.catalogo"
            :seleccionado-id="dispositivos.seleccionadoId"
            @seleccionar="seleccionarDispositivo"
          />
        </BaseCard>
      </div>

      <!-- 2. Última lectura instantánea -->
      <div data-test="contenedor-latest-reading" class="order-2 lg:order-2">
        <LatestReadingCard
          :instantanea="telemetria.ultima?.instantanea ?? null"
          :energia="telemetria.ultima?.energia ?? null"
          :fases-con-ti="dispositivos.seleccionado?.fases_con_ti ?? null"
        />
      </div>

      <!-- 3. Gráfico de potencia activa (Promovido en Mobile a orden 3, en Desktop orden 4 ocupando 2 columnas) -->
      <div data-test="contenedor-power-chart" class="order-3 lg:order-4 lg:col-span-2">
        <BaseCard :titulo="tituloPotencia">
          <PowerChart
            :lecturas="telemetria.instantaneas"
            :rango-horas="rangoPotencia"
            @cambiar-rango="alCambiarRangoPotencia"
          />
        </BaseCard>
      </div>

      <!-- 4. Voltímetros trifásicos (En Mobile orden 4, en Desktop orden 3) -->
      <div data-test="contenedor-voltage-gauges" class="order-4 lg:order-3">
        <VoltageGaugesCard :instantanea="telemetria.ultima?.instantanea ?? null" />
      </div>

      <!-- 5. Panel de alertas (En Mobile orden 5, en Desktop orden 5) -->
      <div data-test="contenedor-alerts-panel" class="order-5 lg:order-5">
        <AlertsPanel :alertas="alertas.items" @resolver="resolverAlerta" />
      </div>

      <!-- 6. Gráfico de energía (En Mobile orden 6, en Desktop orden 6 ocupando 3 columnas) -->
      <div data-test="contenedor-energy-chart" class="order-6 lg:order-6 lg:col-span-3">
        <BaseCard :titulo="tituloEnergia">
          <EnergyChart
            :energias="telemetria.energiasAgregadas"
            :rango="rangoEnergia"
            @cambiar-rango="alCambiarRangoEnergia"
          />
        </BaseCard>
      </div>

      <!-- 7. Histograma de distribución de consumo -->
      <div data-test="contenedor-power-histogram" class="order-7 lg:order-7 lg:col-span-3">
        <BaseCard titulo="Distribución de consumo (potencia activa, últimos 7 días)">
          <PowerHistogramChart :lecturas="telemetria.instantaneasHistograma" />
        </BaseCard>
      </div>
    </div>

    <!-- Modal de Criterios y Normativas Electrotécnicas -->
    <NormativeCriteriaModal :abierto="mostrarNormativas" @cerrar="mostrarNormativas = false" />
  </div>
</template>

<script setup lang="ts">
import AlertsPanel from '@/features/telemetria/components/AlertsPanel.vue'
import DeviceSelector from '@/features/telemetria/components/DeviceSelector.vue'
import EnergyChart from '@/features/telemetria/components/EnergyChart.vue'
import LatestReadingCard from '@/features/telemetria/components/LatestReadingCard.vue'
import PowerChart from '@/features/telemetria/components/PowerChart.vue'
import VoltageGaugesCard from '@/features/telemetria/components/VoltageGaugesCard.vue'
import { useTelemetryDashboard } from '@/features/telemetria/composables/useTelemetryDashboard'
import BaseCard from '@/shared/ui/BaseCard.vue'

const { dispositivos, telemetria, alertas, seleccionarDispositivo, reconectar } =
  useTelemetryDashboard()

async function resolverAlerta(id: number): Promise<void> {
  await alertas.resolver(id)
}
</script>

<template>
  <div class="p-3 sm:p-4">
    <div class="mb-4 flex flex-wrap items-center gap-3">
      <span
        data-test="estado-conexion"
        class="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium"
        :class="{
          'bg-dm-success/15 text-dm-success': telemetria.estadoConexion === 'conectado',
          'bg-dm-warning/15 text-dm-warning': telemetria.estadoConexion === 'conectando',
          'bg-dm-danger/15 text-dm-danger': telemetria.estadoConexion === 'desconectado',
        }"
      >
        <span
          class="h-2 w-2 rounded-full"
          :class="{
            'bg-dm-success animate-pulse': telemetria.estadoConexion === 'conectado',
            'bg-dm-warning animate-ping': telemetria.estadoConexion === 'conectando',
            'bg-dm-danger': telemetria.estadoConexion === 'desconectado',
          }"
        ></span>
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
        class="inline-flex items-center gap-1.5 rounded-lg border border-dm-primary/30 bg-dm-primary/10 px-2.5 py-1 text-xs font-semibold text-dm-primary transition hover:bg-dm-primary/20 cursor-pointer"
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
    </div>

    <p
      v-if="dispositivos.error"
      role="alert"
      class="mb-4 rounded-xl border border-dm-danger/30 bg-dm-danger/10 px-4 py-3 text-sm text-dm-danger"
    >
      {{ dispositivos.error }}
    </p>

    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
      <BaseCard>
        <DeviceSelector
          :dispositivos="dispositivos.catalogo"
          :seleccionado-id="dispositivos.seleccionadoId"
          @seleccionar="seleccionarDispositivo"
        />
      </BaseCard>

      <LatestReadingCard
        :instantanea="telemetria.ultima?.instantanea ?? null"
        :energia="telemetria.ultima?.energia ?? null"
        :fases-con-ti="dispositivos.seleccionado?.fases_con_ti ?? null"
      />

      <VoltageGaugesCard :instantanea="telemetria.ultima?.instantanea ?? null" />
    </div>

    <div class="mt-4 grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-3">
      <div class="lg:col-span-2">
        <BaseCard titulo="Potencia activa (últimas 24 horas)">
          <PowerChart :lecturas="telemetria.instantaneas" />
        </BaseCard>
      </div>

      <AlertsPanel :alertas="alertas.items" @resolver="resolverAlerta" />
    </div>

    <div class="mt-4">
      <BaseCard titulo="Energía (últimos días)">
        <EnergyChart :energias="telemetria.energias" />
      </BaseCard>
    </div>
  </div>
</template>

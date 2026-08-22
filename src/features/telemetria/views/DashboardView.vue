<script setup lang="ts">
import AlertsPanel from '@/features/telemetria/components/AlertsPanel.vue'
import DeviceSelector from '@/features/telemetria/components/DeviceSelector.vue'
import EnergyChart from '@/features/telemetria/components/EnergyChart.vue'
import LatestReadingCard from '@/features/telemetria/components/LatestReadingCard.vue'
import PowerChart from '@/features/telemetria/components/PowerChart.vue'
import VoltageGaugesCard from '@/features/telemetria/components/VoltageGaugesCard.vue'
import { useTelemetryDashboard } from '@/features/telemetria/composables/useTelemetryDashboard'
import BaseCard from '@/shared/ui/BaseCard.vue'

const { dispositivos, telemetria, alertas, seleccionarDispositivo } = useTelemetryDashboard()

async function resolverAlerta(id: number): Promise<void> {
  await alertas.resolver(id)
}
</script>

<template>
  <div class="p-4">
    <div class="mb-4 flex items-center gap-2">
      <span
        class="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium"
        :class="
          telemetria.conectado
            ? 'bg-dm-success/15 text-dm-success'
            : 'bg-dm-danger/15 text-dm-danger'
        "
      >
        <span
          class="h-2 w-2 rounded-full"
          :class="telemetria.conectado ? 'bg-dm-success' : 'bg-dm-danger'"
        ></span>
        {{ telemetria.conectado ? 'En vivo' : 'Desconectado' }}
      </span>
    </div>

    <p
      v-if="dispositivos.error"
      role="alert"
      class="mb-4 rounded-xl border border-dm-danger/30 bg-dm-danger/10 px-4 py-3 text-sm text-dm-danger"
    >
      {{ dispositivos.error }}
    </p>

    <div class="grid gap-4 lg:grid-cols-3">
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
      />

      <VoltageGaugesCard :instantanea="telemetria.ultima?.instantanea ?? null" />
    </div>

    <div class="mt-4 grid gap-4 lg:grid-cols-3">
      <div class="lg:col-span-2">
        <BaseCard titulo="Potencia activa (últimas horas)">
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

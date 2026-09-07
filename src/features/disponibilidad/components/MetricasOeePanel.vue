<script setup lang="ts">
import { onMounted } from 'vue'
import { useDisponibilidadStore } from '@/features/disponibilidad/stores/disponibilidad'
import OeeGauge from '@/features/disponibilidad/components/OeeGauge.vue'
import KpiCardsOee from '@/features/disponibilidad/components/KpiCardsOee.vue'
import DesgloseTiemposBar from '@/features/disponibilidad/components/DesgloseTiemposBar.vue'

const props = defineProps<{
  maquinaId: string
}>()

const store = useDisponibilidadStore()

const opcionesDias = [7, 15, 30]

function seleccionarRango(dias: number): void {
  store.cargarMetricas(props.maquinaId, dias)
}

onMounted(() => {
  store.cargarMetricas(props.maquinaId)
})
</script>

<template>
  <div
    data-test="metricas-oee-panel"
    class="flex flex-col gap-4 rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 shadow-lg backdrop-blur sm:p-5"
  >
    <!-- Cabecera y Selector de Ventana Temporal -->
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 class="text-base sm:text-lg font-bold text-dm-text-0">
          Disponibilidad y Confiabilidad (OEE)
        </h2>
        <p class="text-xs text-dm-text-muted">
          Máquina: <span class="font-mono text-dm-text-0">{{ maquinaId }}</span>
        </p>
      </div>

      <!-- Selector de Días -->
      <div
        class="flex items-center gap-1.5 rounded-lg border border-dm-text-0/10 bg-neutral-900/60 p-1"
      >
        <button
          v-for="dias in opcionesDias"
          :key="dias"
          :data-test="`btn-dias-${dias}`"
          type="button"
          class="rounded-md px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer"
          :class="
            store.dias === dias
              ? 'bg-dm-primary text-neutral-950 shadow-sm'
              : 'text-dm-text-muted hover:text-dm-text-0'
          "
          @click="seleccionarRango(dias)"
        >
          {{ dias }}d
        </button>
      </div>
    </div>

    <!-- Estado de Carga -->
    <div
      v-if="store.cargando"
      data-test="oee-cargando"
      class="flex h-48 items-center justify-center text-xs text-dm-text-muted animate-pulse"
    >
      Cargando métricas OEE...
    </div>

    <!-- Estado de Error -->
    <div
      v-else-if="store.error"
      data-test="oee-error"
      class="flex flex-col items-center justify-center gap-2 rounded-xl border border-dm-danger/30 bg-dm-danger/10 p-6 text-center text-xs text-dm-danger"
    >
      <span>{{ store.error }}</span>
      <button
        type="button"
        class="rounded-md bg-dm-danger/20 px-3 py-1 font-semibold text-dm-danger hover:bg-dm-danger/30 cursor-pointer"
        @click="store.cargarMetricas(maquinaId)"
      >
        Reintentar
      </button>
    </div>

    <!-- Visualización de Métricas -->
    <div v-else-if="store.metricas" class="flex flex-col gap-4">
      <!-- Fila Superior: Gauge OEE + KPIs Confiabilidad -->
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div
          class="flex items-center justify-center rounded-xl border border-dm-text-0/10 bg-dm-surface-0/60 p-3 lg:col-span-1"
        >
          <OeeGauge :porcentaje="store.disponibilidadPorcentaje" />
        </div>
        <div class="lg:col-span-2">
          <KpiCardsOee :metricas="store.metricas" />
        </div>
      </div>

      <!-- Fila Inferior: Desglose de Tiempos de Máquina -->
      <DesgloseTiemposBar :metricas="store.metricas" />
    </div>

    <!-- Estado sin datos -->
    <div v-else class="flex h-36 items-center justify-center text-xs text-dm-text-muted">
      No se registran datos de disponibilidad para este período.
    </div>
  </div>
</template>

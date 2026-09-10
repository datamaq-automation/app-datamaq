<script setup lang="ts">
import { computed, onMounted, onUnmounted } from 'vue'
import {
  KpiCardsProduccion,
  MetricasOeePanel,
  TendenciaProduccionChart,
  useProduccionStore,
} from '@/features/disponibilidad'
import DeviceSelector from '@/features/telemetria/components/DeviceSelector.vue'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'

const dispositivos = useDispositivosStore()
const produccion = useProduccionStore()

onMounted(async () => {
  if (dispositivos.catalogo.length === 0) {
    await dispositivos.cargarCatalogo()
  }
  produccion.iniciarSimulacion()
})

onUnmounted(() => {
  produccion.detenerSimulacion()
})

const maquinaIdActual = computed(() => {
  return dispositivos.seleccionadoId || 'maq-prensa-01'
})

function seleccionarDispositivo(id: string): void {
  dispositivos.seleccionar(id)
}
</script>

<template>
  <div class="disponibilidad-page flex-1 overflow-y-auto">
    <div class="mx-auto max-w-7xl px-4 pt-4 pb-8 sm:px-6">
      <div class="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div class="max-w-xs">
          <DeviceSelector
            :dispositivos="dispositivos.catalogo"
            :seleccionado-id="dispositivos.seleccionadoId"
            @seleccionar="seleccionarDispositivo"
          />
        </div>
        <div class="text-xs text-dm-text-muted">
          Calidad / OEE — Producción, Consumo y Disponibilidad (TPM)
        </div>
      </div>

      <div class="flex flex-col gap-5">
        <!-- Tarjetas KPI de Producción, Energía, Calidad y Eficiencia -->
        <section v-if="produccion.resumen" data-test="seccion-kpis-produccion">
          <h2 class="mb-2 text-sm font-bold text-dm-text-0">
            {{ produccion.resumen.turno }}
          </h2>
          <KpiCardsProduccion
            :resumen="produccion.resumen"
            :calidad-porcentaje="produccion.calidadPorcentaje"
            :eficiencia-porcentaje="produccion.eficienciaPorcentaje"
          />
        </section>

        <!-- Gráfico de Tendencia de Producción por Hora -->
        <section
          v-if="produccion.resumen"
          data-test="seccion-tendencia-produccion"
          class="rounded-2xl border border-dm-text-0/10 bg-dm-surface-0/80 p-4 shadow-lg backdrop-blur sm:p-5"
        >
          <h2 class="mb-1 text-sm font-bold text-dm-text-0">Tendencia de Producción por Hora</h2>
          <p class="mb-2 text-xs text-dm-text-muted">
            Bolsas, manijas e impresiones — conteo de pulsos digitales
          </p>
          <TendenciaProduccionChart :serie-horaria="produccion.resumen.serieHoraria" />
        </section>

        <!-- Disponibilidad, MTBF/MTTR y Desglose de Tiempos de Máquina -->
        <MetricasOeePanel :maquina-id="maquinaIdActual" />
      </div>
    </div>
  </div>
</template>

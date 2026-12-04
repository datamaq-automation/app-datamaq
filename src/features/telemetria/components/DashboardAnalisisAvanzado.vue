<script setup lang="ts">
import type { DiagnosticoFasorial } from '@/core/schemas/diagnosticoFasorial'
import type { EnergiaAgregada, LecturaInstantanea } from '@/core/types/telemetria'
import DiagramaFasorial from '@/features/telemetria/components/DiagramaFasorial.vue'
import DistorsionArmonicaCard from '@/features/telemetria/components/DistorsionArmonicaCard.vue'
import EnergyChart from '@/features/telemetria/components/EnergyChart.vue'
import PowerHistogramChart from '@/features/telemetria/components/PowerHistogramChart.vue'
import VoltageGaugesCard from '@/features/telemetria/components/VoltageGaugesCard.vue'
import BaseCard from '@/shared/ui/BaseCard.vue'

defineProps<{
  abierto: boolean
  instantanea: LecturaInstantanea | null
  fasesConTi: string | null | undefined
  tituloEnergia: string
  energiasAgregadas: EnergiaAgregada[]
  rangoEnergia: '30d' | '12m'
  instantaneasHistograma: LecturaInstantanea[]
  esMonofasico: boolean
  diagnosticoFasorial: DiagnosticoFasorial | null | undefined
}>()

const emit = defineEmits<{
  toggle: []
  cambiarRangoEnergia: [rango: '30d' | '12m', dias: number]
}>()
</script>

<template>
  <!--
    Análisis avanzado: colapsado por defecto (voltímetros, energía, histograma, fasorial).
    No aplica en modo nodo: voltímetros/fasorial son por dispositivo trifásico individual,
    y energía/histograma todavía no tienen endpoint agregado por nodo.
  -->
  <div data-test="seccion-analisis-avanzado" class="mt-3 sm:mt-4 pb-8 sm:pb-2">
    <button
      data-test="btn-toggle-analisis-avanzado"
      type="button"
      class="flex w-full items-center justify-between rounded-xl border border-dm-text-0/10 bg-dm-surface-0/80 px-4 py-3 text-left text-sm font-semibold text-dm-text-0 shadow-sm backdrop-blur transition hover:bg-dm-surface-1 cursor-pointer touch-manipulation"
      :aria-expanded="abierto"
      @click="emit('toggle')"
    >
      <span>Análisis avanzado</span>
      <svg
        class="h-4 w-4 shrink-0 transition-transform duration-200"
        :class="abierto ? 'rotate-180' : ''"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        stroke-width="2"
        aria-hidden="true"
      >
        <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
      </svg>
    </button>

    <div
      data-test="slot-analisis-avanzado"
      class="grid transition-[grid-template-rows,margin] duration-300 ease-out motion-reduce:transition-none"
      :class="abierto ? 'grid-rows-[1fr] mt-3 sm:mt-4' : 'grid-rows-[0fr]'"
    >
      <div class="overflow-hidden">
        <div class="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-3">
          <!-- 5. Voltímetros trifásicos -->
          <div data-test="contenedor-voltage-gauges" class="order-1">
            <VoltageGaugesCard :instantanea="instantanea" :fases-con-ti="fasesConTi ?? undefined" />
          </div>
          <!-- 5b. Distorsión armónica por fase (THD_V contra límite; THD_I solo si es fiable) -->
          <div data-test="contenedor-distorsion-armonica" class="order-1">
            <DistorsionArmonicaCard
              :instantanea="instantanea"
              :fases-con-ti="fasesConTi ?? undefined"
            />
          </div>

          <!-- 6. Gráfico de energía -->
          <div data-test="contenedor-energy-chart" class="order-2 lg:col-span-3">
            <BaseCard :titulo="tituloEnergia">
              <EnergyChart
                :energias="energiasAgregadas"
                :rango="rangoEnergia"
                @cambiar-rango="(r, d) => emit('cambiarRangoEnergia', r, d)"
              />
            </BaseCard>
          </div>

          <!-- 7. Histograma de distribución de consumo -->
          <div data-test="contenedor-power-histogram" class="order-3 lg:col-span-3">
            <BaseCard titulo="Distribución de consumo (potencia activa, últimos 7 días)">
              <PowerHistogramChart :lecturas="instantaneasHistograma" />
            </BaseCard>
          </div>

          <!-- 8. Diagnóstico Fasorial y Rotación de Fases: no aplica en medidor monofásico (D-16) -->
          <div
            v-if="esMonofasico"
            data-test="nota-instalacion-monofasica"
            class="order-4 flex items-center justify-center gap-2 rounded-xl border border-dm-text-0/10 bg-dm-surface-1/40 px-4 py-3 text-sm text-dm-text-muted lg:col-span-3"
          >
            <span aria-hidden="true">🏠</span>
            <span
              >Instalación monofásica: la rotación de fases y el desbalance trifásico no aplican con
              un único conductor instalado.</span
            >
          </div>
          <div
            v-else-if="diagnosticoFasorial"
            data-test="contenedor-diagnostico-fasorial"
            class="order-4 lg:col-span-3"
          >
            <DiagramaFasorial :diagnostico="diagnosticoFasorial" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

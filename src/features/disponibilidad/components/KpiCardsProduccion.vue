<script setup lang="ts">
import { computed } from 'vue'
import type { ResumenTurnoProduccion } from '@/core/types/produccion'
import { formatearEnergia } from '@/shared/utils/format'

const props = defineProps<{
  resumen: ResumenTurnoProduccion
  calidadPorcentaje: number
  eficienciaPorcentaje: number
}>()

function formatearUnidades(valor: number): string {
  return new Intl.NumberFormat('es-AR').format(Math.round(valor))
}

function claseIndicador(porcentaje: number): string {
  if (porcentaje >= 90) return 'text-dm-success'
  if (porcentaje >= 75) return 'text-dm-warning'
  return 'text-dm-danger'
}

const calidadClase = computed(() => claseIndicador(props.calidadPorcentaje))
const eficienciaClase = computed(() => claseIndicador(props.eficienciaPorcentaje))
</script>

<template>
  <div
    data-test="kpi-cards-produccion"
    class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
  >
    <!-- Bolsas Totales -->
    <div class="flex flex-col rounded-xl border border-dm-text-0/10 bg-dm-surface-0/60 p-3.5">
      <div class="flex items-center justify-between text-xs text-dm-text-muted">
        <span>Bolsas</span>
        <span class="text-[10px] font-mono text-dm-primary">Pulsos</span>
      </div>
      <div data-test="kpi-bolsas-totales" class="mt-1 text-lg sm:text-xl font-bold text-dm-text-0">
        {{ formatearUnidades(resumen.bolsasTotales) }}
      </div>
      <span class="text-[11px] text-dm-text-muted">Bolsas producidas (turno)</span>
    </div>

    <!-- Manijas Totales -->
    <div class="flex flex-col rounded-xl border border-dm-text-0/10 bg-dm-surface-0/60 p-3.5">
      <div class="flex items-center justify-between text-xs text-dm-text-muted">
        <span>Manijas</span>
        <span class="text-[10px] font-mono text-dm-info">Pulsos</span>
      </div>
      <div data-test="kpi-manijas-totales" class="mt-1 text-lg sm:text-xl font-bold text-dm-text-0">
        {{ formatearUnidades(resumen.manijasTotales) }}
      </div>
      <span class="text-[11px] text-dm-text-muted">Manijas producidas (turno)</span>
    </div>

    <!-- Impresiones Totales -->
    <div class="flex flex-col rounded-xl border border-dm-text-0/10 bg-dm-surface-0/60 p-3.5">
      <div class="flex items-center justify-between text-xs text-dm-text-muted">
        <span>Impresiones</span>
        <span class="text-[10px] font-mono text-dm-accent">Pulsos</span>
      </div>
      <div
        data-test="kpi-impresiones-totales"
        class="mt-1 text-lg sm:text-xl font-bold text-dm-text-0"
      >
        {{ formatearUnidades(resumen.impresionesTotales) }}
      </div>
      <span class="text-[11px] text-dm-text-muted">Impresiones realizadas (turno)</span>
    </div>

    <!-- Consumo de Energía -->
    <div class="flex flex-col rounded-xl border border-dm-text-0/10 bg-dm-surface-0/60 p-3.5">
      <div class="flex items-center justify-between text-xs text-dm-text-muted">
        <span>Energía</span>
        <span class="text-[10px] font-mono text-dm-success">kWh</span>
      </div>
      <div data-test="kpi-consumo-energia" class="mt-1 text-lg sm:text-xl font-bold text-dm-text-0">
        {{ formatearEnergia(resumen.consumoEnergiaKwh) }}
      </div>
      <span class="text-[11px] text-dm-text-muted">Consumo asociado (turno)</span>
    </div>

    <!-- Calidad -->
    <div class="flex flex-col rounded-xl border border-dm-text-0/10 bg-dm-surface-0/60 p-3.5">
      <div class="flex items-center justify-between text-xs text-dm-text-muted">
        <span>Calidad</span>
        <span class="text-[10px] font-mono text-dm-text-muted">Bolsas/Insumos</span>
      </div>
      <div
        data-test="kpi-calidad-porcentaje"
        class="mt-1 text-lg sm:text-xl font-bold"
        :class="calidadClase"
      >
        {{ calidadPorcentaje.toFixed(1) }}%
      </div>
      <span class="text-[11px] text-dm-text-muted">Bolsas vs. manijas/impresiones</span>
    </div>

    <!-- Eficiencia -->
    <div class="flex flex-col rounded-xl border border-dm-text-0/10 bg-dm-surface-0/60 p-3.5">
      <div class="flex items-center justify-between text-xs text-dm-text-muted">
        <span>Eficiencia</span>
        <span class="text-[10px] font-mono text-dm-text-muted">Real/Teórica</span>
      </div>
      <div
        data-test="kpi-eficiencia-porcentaje"
        class="mt-1 text-lg sm:text-xl font-bold"
        :class="eficienciaClase"
      >
        {{ eficienciaPorcentaje.toFixed(1) }}%
      </div>
      <span class="text-[11px] text-dm-text-muted">Bolsas vs. velocidad teórica</span>
    </div>
  </div>
</template>

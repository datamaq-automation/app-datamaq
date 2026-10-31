<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'

import { obtenerCostoEstimado } from '@/core/services/facturasService'
import type { CostoEstimadoDTO } from '@/core/types/facturas'
import { formatearEnergia, formatearMonedaARS } from '@/shared/utils/format'
import { logError } from '@/shared/utils/logger'

const props = defineProps<{
  plantaId: string
}>()

const costo = ref<CostoEstimadoDTO | null>(null)
const cargando = ref(false)
const error = ref<string | null>(null)

watchEffect(async () => {
  cargando.value = true
  error.value = null
  costo.value = null
  try {
    costo.value = await obtenerCostoEstimado(props.plantaId)
  } catch (e) {
    const mensaje = e instanceof Error ? e.message : 'Error al cargar el costo estimado'
    logError('tarjeta-costo:error', { plantaId: props.plantaId, detalle: mensaje })
    error.value = mensaje
  } finally {
    cargando.value = false
  }
})

const energiaFormateada = computed(() => {
  const valor = costo.value?.kwhConsumidoPeriodoActual ?? null
  return formatearEnergia(valor)
})

const tarifaFormateada = computed(() => {
  const tarifa = costo.value?.valorEnergiaArsKwhPromedio ?? null
  if (tarifa === null) return '—'
  return `$ ${tarifa.toLocaleString('es-AR', {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  })}/kWh`
})

const costoEnergiaFormateado = computed(() => {
  const valor = costo.value?.costoEnergiaArs ?? null
  return formatearMonedaARS(valor)
})

const costoPotenciaFormateado = computed(() => {
  const valor = costo.value?.costoPotenciaArs ?? null
  if (valor === null) return 's/d'
  return formatearMonedaARS(valor)
})

const costoTotalFormateado = computed(() => {
  if (!costo.value) return null
  const energia = costo.value.costoEnergiaArs ?? null
  const potencia = costo.value.costoPotenciaArs ?? null
  if (energia === null) return '—'
  const total = energia + (potencia ?? 0)
  return formatearMonedaARS(total)
})

const vistaDisponible = computed(() => {
  const costo_val = costo.value?.costoEnergiaArs ?? null
  return costo_val !== null
})
</script>

<template>
  <div data-test="tarjeta-costo-energia" class="flex flex-col gap-4">
    <div v-if="cargando" class="text-sm text-dm-text-muted">Cargando...</div>
    <div v-else-if="error" class="text-sm text-dm-danger">{{ error }}</div>

    <template v-else-if="vistaDisponible && costo">
      <!-- Encabezado con período y aviso de tarifa desactualizada -->
      <div class="flex flex-col gap-2">
        <div class="text-sm text-dm-text-muted">
          Período: <span class="font-medium">{{ costo.periodoActual }}</span>
          <span
            v-if="costo.avisoTarifaDesactualizada"
            data-test="aviso-tarifa"
            class="ml-2 text-xs"
          >
            (tarifa de {{ costo.periodoFacturaOrigen }}, >35 días)
          </span>
        </div>
      </div>

      <!-- Energía: kWh, tarifa, costo -->
      <div class="rounded-lg bg-dm-background-secondary p-3">
        <div class="flex items-center justify-between text-sm">
          <span class="text-dm-text-muted">Energía consumida:</span>
          <span data-test="energia-kwh" class="font-semibold">{{ energiaFormateada }}</span>
        </div>
        <div class="mt-1 flex items-center justify-between text-sm">
          <span class="text-dm-text-muted">Tarifa:</span>
          <span data-test="tarifa" class="font-semibold">{{ tarifaFormateada }}</span>
        </div>
        <div class="mt-1 flex items-center justify-between border-t border-dm-border pt-2 text-sm">
          <span class="text-dm-text-muted">Costo energía:</span>
          <span data-test="costo-energia" class="font-semibold text-dm-success">
            {{ costoEnergiaFormateado }}
          </span>
        </div>
      </div>

      <!-- Potencia -->
      <div class="rounded-lg bg-dm-background-secondary p-3">
        <div class="flex items-center justify-between text-sm">
          <span class="text-dm-text-muted">Costo potencia:</span>
          <span
            data-test="costo-potencia"
            :class="costo.costoPotenciaArs === null ? '' : 'text-dm-info'"
            class="font-semibold"
          >
            {{ costoPotenciaFormateado }}
          </span>
        </div>
        <div v-if="costo.motivoPotenciaSinDato" class="mt-1 text-xs text-dm-text-muted">
          {{ costo.motivoPotenciaSinDato }}
        </div>
      </div>

      <!-- Total -->
      <div
        class="rounded-lg border border-dm-text-muted/20 bg-dm-background-secondary p-3 text-center"
      >
        <div class="text-xs text-dm-text-muted">Costo total estimado</div>
        <div data-test="costo-total" class="mt-1 text-2xl font-bold">
          {{ costoTotalFormateado }}
        </div>
      </div>

      <!-- Leyenda: el costo es una estimación provisoria (decisión 2026-10-14, M-2 pendiente) -->
      <p data-test="leyenda-provisoria" class="text-xs text-dm-text-muted">
        Estimación provisoria: puede sobreestimar en meses sin exceso de potencia.
      </p>
    </template>

    <!-- Sin datos disponibles -->
    <div v-else-if="costo && !vistaDisponible" class="rounded-lg bg-dm-background-secondary p-4">
      <div class="text-center text-sm text-dm-text-muted">
        Sin datos de costo estimado para el período {{ costo.periodoActual }}
      </div>
    </div>
  </div>
</template>

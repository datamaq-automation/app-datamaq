<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'

import { costoEstimadoService } from '@/features/facturas/services/costoEstimadoService'
import type { CostoEstimadoDTO } from '@/core/types/facturas'
import { formatearMonedaARS } from '@/shared/utils/format'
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
    costo.value = await costoEstimadoService.obtenerCostoEstimado(props.plantaId)
  } catch (e) {
    const mensaje = e instanceof Error ? e.message : 'Error al cargar costo estimado'
    logError('costo-estimado:error', { plantaId: props.plantaId, detalle: mensaje })
    error.value = mensaje
  } finally {
    cargando.value = false
  }
})

const costoEnergiaFormateado = computed(() => {
  const valor = costo.value?.costoEnergiaArs ?? null
  return formatearMonedaARS(valor)
})

const costoPotenciaFormateado = computed(() => {
  const valor = costo.value?.costoPotenciaArs ?? null
  if (valor === null) return null
  return formatearMonedaARS(valor)
})

const costoTotal = computed(() => {
  if (!costo.value) return null
  const energia = costo.value.costoEnergiaArs ?? null
  const potencia = costo.value.costoPotenciaArs ?? null
  if (energia === null) return null
  return energia + (potencia ?? 0)
})

const costoTotalFormateado = computed(() => {
  const total = costoTotal.value
  if (total === null) return null
  return formatearMonedaARS(total)
})

const tarifaPasadaUnCiclo = computed(() => {
  if (!costo.value?.fechaFacturaUltimaEnergiaArs) return false
  const fecha = new Date(costo.value.fechaFacturaUltimaEnergiaArs)
  const ahora = new Date()
  const diasTranscurridos = (ahora.getTime() - fecha.getTime()) / (1000 * 60 * 60 * 24)
  return diasTranscurridos > 35
})

const fechaFacturaFormateada = computed(() => {
  if (!costo.value?.fechaFacturaUltimaEnergiaArs) return null
  const fecha = new Date(costo.value.fechaFacturaUltimaEnergiaArs)
  return fecha.toLocaleDateString('es-AR', { year: 'numeric', month: 'short', day: 'numeric' })
})

const vistaDisponible = computed(() => {
  return costo.value?.costoEnergiaArs !== null && !costo.value?.motivoEnergySinDato
})
</script>

<template>
  <div data-test="costo-estimado-card" class="flex flex-col gap-4">
    <div v-if="cargando" class="text-sm text-dm-text-muted">Cargando...</div>
    <div v-else-if="error" class="text-sm text-dm-danger">{{ error }}</div>

    <!-- Costo no calculable para esta planta (estructura tarifaria en revisión): no se muestra importe -->
    <div
      v-else-if="costo?.costoEstimadoHabilitado === false"
      data-test="costo-no-disponible"
      class="text-sm text-dm-text-muted"
    >
      {{
        costo.motivoCostoNoDisponible ||
        'Costo estimado no disponible: en revisión de la estructura tarifaria'
      }}
    </div>

    <!-- Sin factura reciente -->
    <div v-else-if="costo?.motivoEnergySinDato" class="text-sm text-dm-text-muted">
      Sin datos — tarifa actual no disponible
    </div>

    <!-- Con datos -->
    <template v-else-if="vistaDisponible && costo">
      <!-- Bloque de energía -->
      <div class="flex items-center justify-between border-b border-dm-border-light pb-3">
        <span class="text-sm text-dm-text-muted">Energía:</span>
        <span data-test="costo-energia" class="font-semibold">{{ costoEnergiaFormateado }}</span>
      </div>

      <!-- Bloque de potencia -->
      <div class="flex items-center justify-between border-b border-dm-border-light pb-3">
        <span class="text-sm text-dm-text-muted">Potencia:</span>
        <span v-if="costoPotenciaFormateado" data-test="costo-potencia" class="font-semibold">
          {{ costoPotenciaFormateado }}
        </span>
        <span v-else data-test="costo-potencia-sin-dato" class="text-xs text-dm-text-muted">
          {{ costo.motivoPotenciaSinDato }}
        </span>
      </div>

      <!-- Total -->
      <div class="flex items-center justify-between border-t-2 border-dm-border pt-3">
        <span class="font-semibold">Total estimado:</span>
        <span data-test="costo-total" class="text-lg font-bold">{{ costoTotalFormateado }}</span>
      </div>

      <!-- Aviso de tarifa desactualizada -->
      <div
        v-if="tarifaPasadaUnCiclo && fechaFacturaFormateada"
        data-test="aviso-tarifa"
        class="mt-2 rounded-lg bg-dm-warning/10 p-3 text-xs text-dm-warning"
      >
        ⚠️ Tarifa de {{ fechaFacturaFormateada }}: más de 35 días sin actualizar
      </div>
      <div v-else-if="fechaFacturaFormateada" class="mt-2 text-xs text-dm-text-muted">
        Tarifa vigente desde {{ fechaFacturaFormateada }}
      </div>

      <!-- Leyenda: el costo es una estimación provisoria (decisión 2026-10-14, M-2 pendiente) -->
      <p data-test="leyenda-provisoria" class="mt-2 text-xs text-dm-text-muted">
        Estimación provisoria: puede sobreestimar en meses sin exceso de potencia.
      </p>
    </template>

    <p v-else data-test="costo-sin-datos" class="text-sm text-dm-text-muted">
      Todavía no hay datos para estimar el costo de este período.
    </p>
  </div>
</template>

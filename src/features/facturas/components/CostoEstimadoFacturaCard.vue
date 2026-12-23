<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'

import { costoEstimadoService } from '@/features/facturas/services/costoEstimadoService'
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
    costo.value = await costoEstimadoService.obtenerCostoEstimado(props.plantaId)
  } catch (e) {
    const mensaje = e instanceof Error ? e.message : 'Error al cargar costo estimado'
    logError('costo-estimado:error', { plantaId: props.plantaId, detalle: mensaje })
    error.value = mensaje
  } finally {
    cargando.value = false
  }
})

const tarifaFormateada = computed(() => {
  const tarifa = costo.value?.valorEnergiaArsKwhPromedio ?? null
  if (tarifa === null) return null
  const formato = { minimumFractionDigits: 3, maximumFractionDigits: 3 }
  return `$ ${tarifa.toLocaleString('es-AR', formato)}/kWh`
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
  if (costo.value?.avisoTarifaDesactualizada) return true
  if (!costo.value?.fechaFacturaUltimaEnergiaArs) return false
  const fecha = new Date(costo.value.fechaFacturaUltimaEnergiaArs)
  const ahora = new Date()
  const diasTranscurridos = (ahora.getTime() - fecha.getTime()) / (1000 * 60 * 60 * 24)
  return diasTranscurridos > 35
})

const fechaFacturaFormateada = computed(() => {
  if (!costo.value?.fechaFacturaUltimaEnergiaArs) return costo.value?.periodoFacturaOrigen ?? null
  const fecha = new Date(costo.value.fechaFacturaUltimaEnergiaArs)
  return fecha.toLocaleDateString('es-AR', { year: 'numeric', month: 'short', day: 'numeric' })
})

const vistaDisponible = computed(() => {
  return costo.value?.costoEnergiaArs !== null && !costo.value?.motivoEnergySinDato
})
</script>

<template>
  <div data-test="costo-estimado-card" class="flex flex-col gap-3">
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
      <p data-test="costo-total" class="text-3xl font-bold tabular-nums text-dm-text-0">
        {{ costoTotalFormateado }}
      </p>
      <dl class="flex flex-wrap gap-x-8 gap-y-3 text-sm">
        <div>
          <dt class="text-xs text-dm-text-muted">Energía</dt>
          <dd>
            <span data-test="costo-energia" class="font-semibold">{{
              costoEnergiaFormateado
            }}</span>
            <span class="block text-xs text-dm-text-muted">
              <span data-test="energia-kwh">{{
                formatearEnergia(costo.kwhConsumidoPeriodoActual)
              }}</span>
              <template v-if="tarifaFormateada">
                a <span data-test="tarifa">{{ tarifaFormateada }}</span></template
              >
            </span>
          </dd>
        </div>
        <div>
          <dt class="text-xs text-dm-text-muted">Potencia</dt>
          <dd v-if="costoPotenciaFormateado" data-test="costo-potencia" class="font-semibold">
            {{ costoPotenciaFormateado }}
          </dd>
          <dd v-else data-test="costo-potencia-sin-dato" class="text-xs text-dm-text-muted">
            {{ costo.motivoPotenciaSinDato }}
          </dd>
        </div>
        <div>
          <dt class="text-xs text-dm-text-muted">Período</dt>
          <dd data-test="costo-periodo" class="font-semibold">{{ costo.periodoActual }}</dd>
        </div>
      </dl>

      <p
        v-if="tarifaPasadaUnCiclo && fechaFacturaFormateada"
        data-test="aviso-tarifa"
        class="text-xs text-dm-warning"
      >
        Tarifa de {{ fechaFacturaFormateada }}: más de 35 días sin actualizar
      </p>
      <p v-else-if="fechaFacturaFormateada" class="text-xs text-dm-text-muted">
        Tarifa vigente desde {{ fechaFacturaFormateada }}
      </p>

      <!-- Leyenda: el costo es una estimación provisoria (decisión 2026-10-14, M-2 pendiente) -->
      <p data-test="leyenda-provisoria" class="text-xs text-dm-text-muted">
        Estimación provisoria: puede sobreestimar en meses sin exceso de potencia.
      </p>
    </template>

    <p v-else data-test="costo-sin-datos" class="text-sm text-dm-text-muted">
      Todavía no hay datos para estimar el costo de este período.
    </p>
  </div>
</template>

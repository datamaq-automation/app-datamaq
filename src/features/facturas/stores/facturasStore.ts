import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { listarFacturas } from '@/core/services/facturasService'
import type { FacturaPeriodoDTO } from '@/core/types/facturas'
import { logError } from '@/shared/utils/logger'

export const useFacturasStore = defineStore('facturas', () => {
  const plantaId = ref<string | null>(null)
  const facturas = ref<FacturaPeriodoDTO[]>([])
  const cargando = ref(false)
  const error = ref<string | null>(null)

  const facturasOrdenadas = computed(() =>
    [...facturas.value].sort((a, b) => a.periodo.localeCompare(b.periodo)),
  )
  const tieneFacturas = computed(() => facturas.value.length > 0)

  // Solo la última solicitud escribe el estado: navegando A → B, una respuesta (o error) tardía de A
  // no pisa las facturas de B (mismo patrón que `_secuencia` en jerarquiaDispositivos).
  let secuencia = 0

  async function cargarHistorico(idPlanta: string): Promise<void> {
    const solicitudId = ++secuencia
    plantaId.value = idPlanta
    cargando.value = true
    error.value = null
    try {
      const resultado = await listarFacturas(idPlanta)
      if (solicitudId !== secuencia) return
      facturas.value = [...resultado].sort((a, b) => a.periodo.localeCompare(b.periodo))
    } catch (e) {
      if (solicitudId !== secuencia) return
      error.value = e instanceof Error ? e.message : 'Error al cargar el histórico de facturas'
      logError('facturas:error_cargar_historico', { error: error.value, plantaId: idPlanta })
    } finally {
      if (solicitudId === secuencia) cargando.value = false
    }
  }

  return {
    plantaId,
    facturas,
    cargando,
    error,
    facturasOrdenadas,
    tieneFacturas,
    cargarHistorico,
  }
})

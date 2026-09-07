import { defineStore } from 'pinia'
import { obtenerMetricasOEE } from '@/core/services/disponibilidadService'
import type { CategoriaOEE, MetricasOEEResponse } from '@/core/types/disponibilidad'
import { logError, logInfo } from '@/shared/utils/logger'

export const useDisponibilidadStore = defineStore('disponibilidad', {
  state: () => ({
    metricas: null as MetricasOEEResponse | null,
    cargando: false,
    error: null as string | null,
    dias: 7,
    maquinaId: null as string | null,
  }),
  getters: {
    categoriaOee: (state): CategoriaOEE => {
      const p = state.metricas?.disponibilidad_oee_porcentaje ?? 75
      if (p >= 85) return 'excelente'
      if (p >= 70) return 'aceptable'
      return 'critico'
    },
    tiempoPlanificadoSegundos: (state): number => {
      if (!state.metricas) return 0
      return Math.max(
        0,
        state.metricas.tiempo_total_segundos - state.metricas.tiempo_parada_programada_segundos,
      )
    },
    disponibilidadPorcentaje: (state): number => {
      return state.metricas?.disponibilidad_oee_porcentaje ?? 0
    },
  },
  actions: {
    async cargarMetricas(maquinaId: string, dias?: number): Promise<void> {
      this.maquinaId = maquinaId
      if (dias !== undefined) this.dias = dias
      this.cargando = true
      this.error = null

      try {
        const res = await obtenerMetricasOEE(maquinaId, { dias: this.dias })
        this.metricas = res
        logInfo('disponibilidad:metricas_cargadas', {
          maquinaId,
          dias: this.dias,
          oee: res.disponibilidad_oee_porcentaje,
        })
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Error al cargar métricas OEE'
        this.error = msg
        this.metricas = null
        logError('disponibilidad:error_carga', { maquinaId, error: msg })
      } finally {
        this.cargando = false
      }
    },
  },
})

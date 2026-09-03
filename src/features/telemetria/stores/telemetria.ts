import { defineStore } from 'pinia'

import {
  listarEnergiasAgregadas,
  listarInstantaneas,
  obtenerUltimaTelemetria,
} from '@/core/services/telemetry'
import type { EnergiaAgregada, LecturaInstantanea, TelemetriaLatest } from '@/core/types/telemetria'
import type { EstadoConexion } from '@/core/types/websocket'
import {
  fusionarLecturaEnVivo,
  podarPorVentana,
  type LecturaConOrigen,
  type OrigenLectura,
} from '@/features/telemetria/dominio/ventanaTelemetria'
import { useConexionStore } from '@/features/telemetria/stores/conexion'
import {
  HORAS_HISTOGRAMA_DEFAULT,
  HORAS_HISTORICO_DEFAULT,
  LIMIT_TELEMETRIA_MAX,
} from '@/shared/config/constants'
import { logDebug, logError } from '@/shared/utils/logger'

export { podarPorVentana }
export type { LecturaConOrigen, OrigenLectura }

/**
 * Token de secuencia para `cargarInstantaneas`: si dos solicitudes quedan en vuelo (ej. un
 * cambio de rango rápido, o el poll de fallback superpuesto con un clic del usuario), evita que
 * la que resuelve última pise el resultado de la que se pidió más recientemente.
 */
let secuenciaInstantaneas = 0

export const useTelemetriaStore = defineStore('telemetria', {
  state: () => ({
    ultima: null as TelemetriaLatest | null,
    instantaneas: [] as LecturaConOrigen[],
    instantaneasHistograma: [] as LecturaInstantanea[],
    energiasAgregadas: [] as EnergiaAgregada[],
    cargandoUltima: false,
    cargandoInstantaneas: false,
    cargandoHistograma: false,
    cargandoEnergias: false,
    errorUltima: null as string | null,
    errorInstantaneas: null as string | null,
    errorHistograma: null as string | null,
    errorEnergias: null as string | null,
    error: null as string | null,
    ventanaHorasActiva: HORAS_HISTORICO_DEFAULT as number,
  }),
  getters: {
    cargando: (state) =>
      state.cargandoUltima ||
      state.cargandoInstantaneas ||
      state.cargandoHistograma ||
      state.cargandoEnergias,
    estadoConexion(): EstadoConexion {
      return useConexionStore().estadoConexion
    },
    conectado(): boolean {
      return useConexionStore().conectado
    },
    conectando(): boolean {
      return useConexionStore().conectando
    },
    desconectado(): boolean {
      return useConexionStore().desconectado
    },
  },
  actions: {
    async cargarUltima(deviceId: string): Promise<void> {
      this.cargandoUltima = true
      this.errorUltima = null
      this.error = null
      try {
        this.ultima = await obtenerUltimaTelemetria(deviceId)
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Error al cargar telemetría'
        this.errorUltima = msg
        this.error = msg
      } finally {
        this.cargandoUltima = false
      }
    },
    async cargarInstantaneas(
      deviceId: string,
      hours: number = HORAS_HISTORICO_DEFAULT,
    ): Promise<void> {
      const solicitudId = ++secuenciaInstantaneas
      this.ventanaHorasActiva = hours
      this.cargandoInstantaneas = true
      this.errorInstantaneas = null
      this.error = null
      try {
        const resultado = await listarInstantaneas(deviceId, undefined, hours)
        // Ya hay una solicitud más nueva en curso o resuelta: descartar esta respuesta tardía.
        if (solicitudId !== secuenciaInstantaneas) return
        this.instantaneas = resultado.map((l) => ({ ...l, origen: 'historico' as const }))
      } catch (e) {
        if (solicitudId !== secuenciaInstantaneas) return
        const msg = e instanceof Error ? e.message : 'Error al cargar histórico de potencia'
        this.errorInstantaneas = msg
        this.error = msg
      } finally {
        if (solicitudId === secuenciaInstantaneas) this.cargandoInstantaneas = false
      }
    },
    async cargarInstantaneasHistograma(
      deviceId: string,
      hours: number = HORAS_HISTOGRAMA_DEFAULT,
    ): Promise<void> {
      this.cargandoHistograma = true
      this.errorHistograma = null
      this.error = null
      try {
        this.instantaneasHistograma = await listarInstantaneas(
          deviceId,
          LIMIT_TELEMETRIA_MAX,
          hours,
        )
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Error al cargar distribución de consumo'
        this.errorHistograma = msg
        this.error = msg
      } finally {
        this.cargandoHistograma = false
      }
    },
    async cargarEnergiasAgregadas(
      deviceId: string,
      granularidad: 'day' | 'month' = 'day',
      days?: number,
      timezone?: string,
    ): Promise<void> {
      this.cargandoEnergias = true
      this.errorEnergias = null
      this.error = null
      try {
        this.energiasAgregadas = await listarEnergiasAgregadas(
          deviceId,
          granularidad,
          days,
          timezone,
        )
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Error al cargar histórico de energía'
        this.errorEnergias = msg
        this.error = msg
      } finally {
        this.cargandoEnergias = false
      }
    },
    aplicarMensajeEnVivo(lectura: LecturaInstantanea): void {
      try {
        this.ultima = {
          device_id: lectura.dispositivo_id,
          instantanea: lectura,
          energia: this.ultima?.energia ?? null,
        }
        this.instantaneas = fusionarLecturaEnVivo(
          this.instantaneas,
          lectura,
          this.ventanaHorasActiva,
        )
        logDebug('telemetria_store:mensaje_en_vivo_aplicado', {
          dispositivo_id: lectura.dispositivo_id,
          registrado_en: lectura.registrado_en,
        })
      } catch (err) {
        logError('telemetria_store:error_aplicar_en_vivo', { error: err })
      }
    },

    fijarEstadoConexion(estado: EstadoConexion): void {
      useConexionStore().fijarEstadoConexion(estado)
    },
  },
})

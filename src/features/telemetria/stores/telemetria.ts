import { defineStore } from 'pinia'

import {
  listarEnergias,
  listarEnergiasAgregadas,
  listarInstantaneas,
  obtenerUltimaTelemetria,
} from '@/core/services/telemetry'
import type {
  AcumuladoEnergia,
  EnergiaAgregada,
  LecturaInstantanea,
  TelemetriaLatest,
} from '@/core/types/telemetria'
import type { EstadoConexion } from '@/core/types/websocket'
import {
  DIAS_HISTORICO_DEFAULT,
  HORAS_HISTOGRAMA_DEFAULT,
  HORAS_HISTORICO_DEFAULT,
  LIMIT_TELEMETRIA_MAX,
} from '@/shared/config/constants'
import { logDebug, logError } from '@/shared/utils/logger'

/** Origen de una lectura instantánea en memoria: sólo para distinguir en el gráfico, nunca se envía al backend. */
export type OrigenLectura = 'historico' | 'vivo'
export type LecturaConOrigen = LecturaInstantanea & { origen?: OrigenLectura }

/**
 * Token de secuencia para `cargarInstantaneas`: si dos solicitudes quedan en vuelo (ej. un
 * cambio de rango rápido, o el poll de fallback superpuesto con un clic del usuario), evita que
 * la que resuelve última pise el resultado de la que se pidió más recientemente.
 */
let secuenciaInstantaneas = 0

/** Descarta lecturas más viejas que `horas` respecto de `ahora` (por defecto, el momento actual). */
export function podarPorVentana(
  lecturas: LecturaConOrigen[],
  horas: number,
  ahora: number = Date.now(),
): LecturaConOrigen[] {
  const corteMs = ahora - horas * 3_600_000
  return lecturas.filter((l) => new Date(l.registrado_en).getTime() >= corteMs)
}

export const useTelemetriaStore = defineStore('telemetria', {
  state: () => ({
    ultima: null as TelemetriaLatest | null,
    instantaneas: [] as LecturaConOrigen[],
    instantaneasHistograma: [] as LecturaInstantanea[],
    energias: [] as AcumuladoEnergia[],
    energiasAgregadas: [] as EnergiaAgregada[],
    cargando: false,
    error: null as string | null,
    estadoConexion: 'desconectado' as EstadoConexion,
    ventanaHorasActiva: HORAS_HISTORICO_DEFAULT as number,
  }),
  getters: {
    conectado: (state) => state.estadoConexion === 'conectado',
    conectando: (state) => state.estadoConexion === 'conectando',
    desconectado: (state) => state.estadoConexion === 'desconectado',
  },
  actions: {
    async cargarUltima(deviceId: string): Promise<void> {
      this.cargando = true
      this.error = null
      try {
        this.ultima = await obtenerUltimaTelemetria(deviceId)
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar telemetría'
      } finally {
        this.cargando = false
      }
    },
    async cargarInstantaneas(
      deviceId: string,
      hours: number = HORAS_HISTORICO_DEFAULT,
    ): Promise<void> {
      const solicitudId = ++secuenciaInstantaneas
      this.ventanaHorasActiva = hours
      this.cargando = true
      this.error = null
      try {
        const resultado = await listarInstantaneas(deviceId, undefined, hours)
        // Ya hay una solicitud más nueva en curso o resuelta: descartar esta respuesta tardía.
        if (solicitudId !== secuenciaInstantaneas) return
        this.instantaneas = resultado.map((l) => ({ ...l, origen: 'historico' as const }))
      } catch (e) {
        if (solicitudId !== secuenciaInstantaneas) return
        this.error = e instanceof Error ? e.message : 'Error al cargar histórico de potencia'
      } finally {
        if (solicitudId === secuenciaInstantaneas) this.cargando = false
      }
    },
    async cargarInstantaneasHistograma(
      deviceId: string,
      hours: number = HORAS_HISTOGRAMA_DEFAULT,
    ): Promise<void> {
      this.cargando = true
      this.error = null
      try {
        this.instantaneasHistograma = await listarInstantaneas(
          deviceId,
          LIMIT_TELEMETRIA_MAX,
          hours,
        )
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar distribución de consumo'
      } finally {
        this.cargando = false
      }
    },
    async cargarEnergias(deviceId: string, days: number = DIAS_HISTORICO_DEFAULT): Promise<void> {
      this.cargando = true
      this.error = null
      try {
        this.energias = await listarEnergias(deviceId, undefined, days)
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar histórico de energía'
      } finally {
        this.cargando = false
      }
    },
    async cargarEnergiasAgregadas(
      deviceId: string,
      granularidad: 'day' | 'month' = 'day',
      days?: number,
      timezone?: string,
    ): Promise<void> {
      this.cargando = true
      this.error = null
      try {
        this.energiasAgregadas = await listarEnergiasAgregadas(
          deviceId,
          granularidad,
          days,
          timezone,
        )
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar histórico de energía'
      } finally {
        this.cargando = false
      }
    },
    aplicarMensajeEnVivo(lectura: LecturaInstantanea): void {
      try {
        this.ultima = {
          device_id: lectura.dispositivo_id,
          instantanea: lectura,
          energia: this.ultima?.energia ?? null,
        }
        if (Array.isArray(this.instantaneas) && this.instantaneas.length > 0) {
          const existe = this.instantaneas.some((i) => i.registrado_en === lectura.registrado_en)
          if (!existe) {
            const combinadas = [...this.instantaneas, { ...lectura, origen: 'vivo' as const }].sort(
              (a, b) => new Date(a.registrado_en).getTime() - new Date(b.registrado_en).getTime(),
            )
            this.instantaneas = podarPorVentana(combinadas, this.ventanaHorasActiva)
          }
        }
        logDebug('telemetria_store:mensaje_en_vivo_aplicado', {
          dispositivo_id: lectura.dispositivo_id,
          registrado_en: lectura.registrado_en,
        })
      } catch (err) {
        logError('telemetria_store:error_aplicar_en_vivo', { error: err })
      }
    },

    fijarEstadoConexion(estado: EstadoConexion): void {
      this.estadoConexion = estado
    },
    fijarConectado(conectado: boolean): void {
      this.estadoConexion = conectado ? 'conectado' : 'desconectado'
    },
  },
})

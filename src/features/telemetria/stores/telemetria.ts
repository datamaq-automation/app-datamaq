import { defineStore } from 'pinia'

import { registrarHookPurga } from '@/core/services/purgaSesion'
import type { DiagnosticoFasorial } from '@/core/schemas/diagnosticoFasorial'
import {
  listarEnergiasAgregadasConCorte,
  listarInstantaneas,
  listarVentanaInstantaneas,
  obtenerDiagnosticoFasorial,
  obtenerUltimaTelemetria,
} from '@/core/services/telemetry'
import type { EnergiaAgregada, LecturaInstantanea, TelemetriaLatest } from '@/core/types/telemetria'
import type { EstadoConexion } from '@/core/types/websocket'
import {
  agruparTelemetriaPorBuckets,
  fusionarLecturaEnVivo,
  limiteInstantaneasParaVentana,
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

const TTL_CACHE_INSTANTANEAS_MS = 30_000

interface CacheInstantaneasEntrada {
  timestamp: number
  lecturas: LecturaConOrigen[]
  datosDesde: Date | null
  potenciaReferenciaW: number | null
  spanMinutos: number
}

const cacheInstantaneas = new Map<string, CacheInstantaneasEntrada>()

export function limpiarCacheInstantaneas(): void {
  cacheInstantaneas.clear()
}

// Hook de purga de sesión atómica (ISO 27001 A.8.11 / Issue #74)
registrarHookPurga(() => {
  limpiarCacheInstantaneas()
})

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
    /** Corte de retención de la energía (`X-Datos-Desde`); `null` = sin corte informado. */
    datosDesdeEnergias: null as Date | null,
    cargandoUltima: false,
    cargandoInstantaneas: false,
    cargandoHistograma: false,
    cargandoEnergias: false,
    errorUltima: null as string | null,
    errorInstantaneas: null as string | null,
    errorHistograma: null as string | null,
    errorEnergias: null as string | null,
    diagnosticoFasorial: null as DiagnosticoFasorial | null,
    cargandoDiagnosticoFasorial: false,
    errorDiagnosticoFasorial: null as string | null,
    ventanaHorasActiva: HORAS_HISTORICO_DEFAULT as number,
    /** Extremo derecho de la ventana del gráfico: `null` = en vivo; un `Date` = modo histórico. */
    hastaActiva: null as Date | null,
    /** Corte de retención del dispositivo (`X-Datos-Desde`); `null` = sin corte conocido. */
    datosDesdeInstantaneas: null as Date | null,
    /** Techo de referencia del eje Y (`X-Potencia-Referencia-W`); `null` = sin referencia. */
    potenciaReferenciaInstantaneas: null as number | null,
  }),
  getters: {
    cargando: (state) =>
      state.cargandoUltima ||
      state.cargandoInstantaneas ||
      state.cargandoHistograma ||
      state.cargandoEnergias,
    /** Error agregado para el banner del dashboard: la primera falla per-recurso activa. */
    error: (state) =>
      state.errorUltima ?? state.errorInstantaneas ?? state.errorHistograma ?? state.errorEnergias,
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
    modoHistorico: (state): boolean => state.hastaActiva !== null,
    /**
     * Retorna las instantáneas agrupadas por buckets de tiempo según la granularidad
     * óptima de la ventana horaria activa (~15 a 48 puntos de densidad constante).
     */
    instantaneasAgrupadas(state): LecturaConOrigen[] {
      if (!state.instantaneas) return []
      return agruparTelemetriaPorBuckets(state.instantaneas, state.ventanaHorasActiva)
    },
  },
  actions: {
    async cargarUltima(deviceId: string): Promise<void> {
      this.cargandoUltima = true
      this.errorUltima = null
      try {
        this.ultima = await obtenerUltimaTelemetria(deviceId)
      } catch (e) {
        this.errorUltima = e instanceof Error ? e.message : 'Error al cargar telemetría'
      } finally {
        this.cargandoUltima = false
      }
    },
    async cargarInstantaneas(
      deviceId: string,
      hours: number = HORAS_HISTORICO_DEFAULT,
      forzar: boolean = false,
      hasta: Date | null = null,
    ): Promise<void> {
      const solicitudId = ++secuenciaInstantaneas
      this.ventanaHorasActiva = hours
      this.hastaActiva = hasta
      this.errorInstantaneas = null

      const cacheKey = `${deviceId}:${hours}:${hasta?.toISOString() ?? 'vivo'}`
      const ahora = Date.now()
      const enCache = cacheInstantaneas.get(cacheKey)

      if (!forzar && enCache && ahora - enCache.timestamp < TTL_CACHE_INSTANTANEAS_MS) {
        this.instantaneas = enCache.lecturas
        this.datosDesdeInstantaneas = enCache.datosDesde
        this.potenciaReferenciaInstantaneas = enCache.potenciaReferenciaW
        this.cargandoInstantaneas = false
        return
      }

      this.cargandoInstantaneas = true
      logDebug('telemetria:peticion_instantaneas', { deviceId, hours, hasta })
      try {
        const {
          items: resultado,
          datosDesde,
          potenciaReferenciaW,
        } = await listarVentanaInstantaneas(
          deviceId,
          limiteInstantaneasParaVentana(hours),
          hours,
          hasta,
        )
        // Ya hay una solicitud más nueva en curso o resuelta: descartar esta respuesta tardía.
        if (solicitudId !== secuenciaInstantaneas) return
        // En modo histórico la poda se ancla en `hasta`, no en la lectura más reciente.
        const lecturasVentana = podarPorVentana(
          resultado as LecturaConOrigen[],
          hours,
          hasta?.getTime(),
        )
        const lecturasConOrigen = lecturasVentana.map((l) => ({
          ...l,
          origen: 'historico' as const,
        }))
        this.instantaneas = lecturasConOrigen
        this.datosDesdeInstantaneas = datosDesde
        this.potenciaReferenciaInstantaneas = potenciaReferenciaW

        const primera = lecturasConOrigen[0]?.registrado_en
        const ultima = lecturasConOrigen[lecturasConOrigen.length - 1]?.registrado_en
        const spanMinutos =
          primera && ultima
            ? Math.round((new Date(ultima).getTime() - new Date(primera).getTime()) / 60000)
            : 0

        cacheInstantaneas.set(cacheKey, {
          timestamp: ahora,
          lecturas: lecturasConOrigen,
          datosDesde,
          potenciaReferenciaW,
          spanMinutos,
        })

        // logInfo('telemetria:diagnostico_agrupacion', {
        //   deviceId,
        //   spanMinutos,
        //   ...diagnosticarAgrupacion(lecturasConOrigen, hours),
        // })
      } catch (e) {
        if (solicitudId !== secuenciaInstantaneas) return
        this.errorInstantaneas =
          e instanceof Error ? e.message : 'Error al cargar histórico de potencia'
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
      try {
        this.instantaneasHistograma = await listarInstantaneas(
          deviceId,
          LIMIT_TELEMETRIA_MAX,
          hours,
        )
      } catch (e) {
        this.errorHistograma =
          e instanceof Error ? e.message : 'Error al cargar distribución de consumo'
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
      try {
        const { items, datosDesde } = await listarEnergiasAgregadasConCorte(
          deviceId,
          granularidad,
          days,
          timezone,
        )
        this.energiasAgregadas = items
        this.datosDesdeEnergias = datosDesde
      } catch (e) {
        this.errorEnergias = e instanceof Error ? e.message : 'Error al cargar histórico de energía'
      } finally {
        this.cargandoEnergias = false
      }
    },
    aplicarMensajeEnVivo(lectura: LecturaInstantanea): void {
      try {
        // El transporte legacy del WS (`normalizarLecturaInstantanea`) no emite el bloque
        // `analitica`: la clave llega ausente (`undefined`), no en `null`. Perderla apagaba el
        // veredicto de calidad hasta la siguiente respuesta REST. `null` sí es una abstención
        // deliberada del backend (semántica `SIN_DATOS`, `docs/contratos-api.md` §3.1.1) y se
        // respeta tal cual.
        const analiticaPrevia = this.ultima?.analitica ?? this.ultima?.instantanea?.analitica
        const analitica = lectura.analitica === undefined ? analiticaPrevia : lectura.analitica
        this.ultima = {
          device_id: lectura.dispositivo_id,
          instantanea: { ...lectura, analitica },
          energia: this.ultima?.energia ?? null,
          analitica,
        }
        // Modo histórico (D5): la última lectura sigue en vivo, pero la ventana del gráfico es un
        // período del pasado y no recibe lecturas de "ahora".
        if (this.hastaActiva !== null) return
        this.instantaneas = fusionarLecturaEnVivo(
          this.instantaneas,
          lectura,
          this.ventanaHorasActiva,
        )
      } catch (err) {
        logError('telemetria_store:error_aplicar_en_vivo', { error: err })
      }
    },

    fijarEstadoConexion(estado: EstadoConexion): void {
      useConexionStore().fijarEstadoConexion(estado)
    },

    async cargarDiagnosticoFasorial(deviceId: string): Promise<void> {
      this.cargandoDiagnosticoFasorial = true
      this.errorDiagnosticoFasorial = null
      try {
        this.diagnosticoFasorial = await obtenerDiagnosticoFasorial(deviceId)
      } catch (err) {
        this.errorDiagnosticoFasorial =
          err instanceof Error ? err.message : 'Error al cargar diagnóstico fasorial'
      } finally {
        this.cargandoDiagnosticoFasorial = false
      }
    },
  },
})

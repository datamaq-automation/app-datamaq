import { defineStore } from 'pinia'

import {
  listarEnergias,
  listarInstantaneas,
  obtenerUltimaTelemetria,
} from '@/core/services/telemetry'
import type {
  AcumuladoEnergia,
  LecturaInstantanea,
  TelemetriaLatest,
} from '@/core/types/telemetria'
import type { EstadoConexion } from '@/core/types/websocket'
import { DIAS_HISTORICO_DEFAULT, HORAS_HISTORICO_DEFAULT } from '@/shared/config/constants'

export const useTelemetriaStore = defineStore('telemetria', {
  state: () => ({
    ultima: null as TelemetriaLatest | null,
    instantaneas: [] as LecturaInstantanea[],
    energias: [] as AcumuladoEnergia[],
    cargando: false,
    error: null as string | null,
    estadoConexion: 'desconectado' as EstadoConexion,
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
      this.cargando = true
      this.error = null
      try {
        this.instantaneas = await listarInstantaneas(deviceId, undefined, hours)
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar histórico de potencia'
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
    aplicarMensajeEnVivo(lectura: LecturaInstantanea): void {
      this.ultima = {
        device_id: lectura.dispositivo_id,
        instantanea: lectura,
        energia: this.ultima?.energia ?? null,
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

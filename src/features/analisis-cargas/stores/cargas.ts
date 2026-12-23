import { defineStore } from 'pinia'

import { ApiError } from '@/core/http/client'
import {
  actualizarCarga as actualizarCargaService,
  analizarConsumo as analizarConsumoService,
  corregirIntervalo as corregirIntervaloService,
  crearCarga as crearCargaService,
  inicializarPresets as inicializarPresetsService,
  listarCargas as listarCargasService,
  listarIntervalos as listarIntervalosService,
  obtenerAtribucion as obtenerAtribucionService,
  obtenerPresets as obtenerPresetsService,
} from '@/core/services/cargasService'
import type {
  AtribucionConsumo,
  Carga,
  CargaCreate,
  CargaUpdate,
  IntervaloActividad,
  ItemAtribucion,
} from '@/core/types/cargas'
import { logDebug, logError, logInfo } from '@/shared/utils/logger'

export const useCargasStore = defineStore('cargas', {
  state: () => ({
    deviceId: null as string | null,
    cargas: [] as Carga[],
    presets: [] as Carga[],
    atribucion: null as AtribucionConsumo | null,
    intervalos: [] as IntervaloActividad[],
    diasAnalisis: 7,
    cargando: false,
    analizando: false,
    guardando: false,
    error: null as string | null,
  }),
  getters: {
    cargasActivas: (state): Carga[] => state.cargas.filter((c) => c.activa),
    tieneCargas: (state): boolean => state.cargas.length > 0,
    itemsAtribucion: (state): ItemAtribucion[] => state.atribucion?.items ?? [],
    /** Aparatos del catálogo con consumo atribuido (excluye el ítem «No atribuido»). */
    aparatosAtribuidos: (state): number =>
      (state.atribucion?.items ?? []).filter((i) => i.carga_id !== null).length,
    intervalosPendientes: (state): IntervaloActividad[] =>
      state.intervalos.filter((i) => !i.esta_atribuido),
    porcentajeResidual: (state): number => state.atribucion?.residual_porcentaje ?? 0,
  },
  actions: {
    async cargarTodo(deviceId: string, dias?: number): Promise<void> {
      this.deviceId = deviceId
      if (dias !== undefined) this.diasAnalisis = dias
      this.cargando = true
      this.error = null

      try {
        await Promise.all([
          this.cargarCargas(deviceId),
          this.cargarAtribucion(deviceId, this.diasAnalisis),
          this.cargarIntervalos(deviceId, this.diasAnalisis, true),
        ])
        logDebug('cargas:todo_cargado', {
          deviceId,
          totalCargas: this.cargas.length,
          totalIntervalos: this.intervalos.length,
        })
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar datos de cargas'
        logError('cargas:error_cargar_todo', { error: this.error, deviceId })
      } finally {
        this.cargando = false
      }
    },

    async cargarCargas(deviceId: string): Promise<void> {
      this.cargas = await listarCargasService(deviceId)
    },

    async cargarPresets(): Promise<void> {
      this.presets = await obtenerPresetsService()
    },

    async inicializarPresetsCatalogo(deviceId: string): Promise<void> {
      this.cargando = true
      this.error = null
      try {
        this.cargas = await inicializarPresetsService(deviceId)
        logDebug('cargas:presets_inicializados', {
          deviceId,
          total: this.cargas.length,
        })
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al inicializar catálogo de presets'
        logError('cargas:error_inicializar_presets', { error: this.error, deviceId })
        throw e
      } finally {
        this.cargando = false
      }
    },

    async crearCarga(payload: CargaCreate): Promise<Carga> {
      this.guardando = true
      this.error = null
      try {
        const nueva = await crearCargaService(payload)
        this.cargas.push(nueva)
        logDebug('cargas:creada', { id: nueva.id, nombre: nueva.nombre })
        return nueva
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al crear carga'
        logError('cargas:error_crear', { error: this.error })
        throw e
      } finally {
        this.guardando = false
      }
    },

    async actualizarCarga(id: string, payload: CargaUpdate): Promise<Carga> {
      this.guardando = true
      this.error = null
      try {
        const actualizada = await actualizarCargaService(id, payload)
        const idx = this.cargas.findIndex((c) => c.id === id)
        if (idx !== -1) {
          this.cargas[idx] = actualizada
        }
        logDebug('cargas:actualizada', { id, nombre: actualizada.nombre })
        return actualizada
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al actualizar carga'
        logError('cargas:error_actualizar', { error: this.error, id })
        throw e
      } finally {
        this.guardando = false
      }
    },

    async cargarAtribucion(deviceId: string, dias?: number): Promise<void> {
      const d = dias ?? this.diasAnalisis
      this.atribucion = await obtenerAtribucionService(deviceId, d)
    },

    async cargarIntervalos(
      deviceId: string,
      dias?: number,
      soloNoAtribuidos = true,
    ): Promise<void> {
      const d = dias ?? this.diasAnalisis
      this.intervalos = await listarIntervalosService(deviceId, d, soloNoAtribuidos)
    },

    async ejecutarAnalisis(deviceId: string, dias?: number): Promise<void> {
      const d = dias ?? this.diasAnalisis
      this.analizando = true
      this.error = null
      try {
        await analizarConsumoService(deviceId, d)
        await Promise.all([
          this.cargarAtribucion(deviceId, d),
          this.cargarIntervalos(deviceId, d, true),
        ])
        logDebug('cargas:analisis_completado', { deviceId, dias: d })
      } catch (e) {
        if (
          (e instanceof ApiError && e.status === 403) ||
          (e instanceof Error &&
            ((e as unknown as { status?: number }).status === 403 ||
              e.message.toLowerCase().includes('forbidden') ||
              e.message.includes('403')))
        ) {
          this.error = 'No posees permisos de operador para disparar un nuevo análisis.'
        } else {
          this.error = e instanceof Error ? e.message : 'Error al ejecutar análisis de cargas'
        }
        logError('cargas:error_analisis', { error: this.error, deviceId })
        throw e
      } finally {
        this.analizando = false
      }
    },

    async corregirIntervalo(
      intervaloId: number,
      cargaId: string | null,
      notas?: string,
    ): Promise<void> {
      this.guardando = true
      this.error = null
      try {
        const corregido = await corregirIntervaloService(intervaloId, {
          carga_id: cargaId,
          notas,
        })
        if (corregido.esta_atribuido || cargaId !== null) {
          this.intervalos = this.intervalos.filter((i) => i.id !== intervaloId)
        } else {
          const idx = this.intervalos.findIndex((i) => i.id === intervaloId)
          if (idx !== -1) {
            this.intervalos[idx] = corregido
          }
        }
        logInfo('cargas:intervalo_corregido', { intervaloId, cargaId })
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al corregir intervalo'
        logError('cargas:error_corregir_intervalo', { error: this.error, intervaloId })
        throw e
      } finally {
        this.guardando = false
      }
    },
    limpiarError(): void {
      this.error = null
    },
  },
})

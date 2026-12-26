import { defineStore } from 'pinia'
import { confirmarFirmaCarga, listarCargasInferidas } from '@/core/services/cargasService'
import {
  actualizarMaquina as actualizarMaquinaService,
  crearMaquina as crearMaquinaService,
  listarMaquinas as listarMaquinasService,
  obtenerHistograma as obtenerHistogramaService,
} from '@/core/services/maquinasService'
import type { Carga, ConfirmarFirmaRequest } from '@/core/types/cargas'
import type {
  HistogramaPotencia,
  Maquina,
  MaquinaCreate,
  MaquinaUpdate,
} from '@/core/types/maquina'
import { logDebug, logError } from '@/shared/utils/logger'

/**
 * La firma ya quedó CONFIRMADA en el backend, pero la máquina no se pudo crear. No se revierte la
 * firma: el operador da de alta la máquina desde «Nueva máquina».
 */
export class ErrorMaquinaNoCreada extends Error {}

export const useMaquinasStore = defineStore('maquinas', {
  state: () => ({
    maquinas: [] as Maquina[],
    /** Cargas con firma INFERIDA pendiente de confirmar (#208). El id es el de la carga. */
    maquinasInferidas: [] as Carga[],
    cargando: false,
    cargandoInferidas: false,
    guardando: false,
    error: null as string | null,
    /** Aparte de `error`, que lo pisan las cargas en paralelo: sin él, una falla se ve como «no hay». */
    errorListado: null as string | null,
  }),
  getters: {
    tieneMaquinas: (state): boolean => state.maquinas.length > 0,
    tieneMaquinasInferidas: (state): boolean => state.maquinasInferidas.length > 0,
  },
  actions: {
    async listarMaquinas(): Promise<void> {
      this.cargando = true
      this.error = null
      this.errorListado = null
      try {
        this.maquinas = await listarMaquinasService()
        logDebug('maquinas:catalogo_cargado', { total: this.maquinas.length })
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar máquinas'
        this.errorListado = this.error
        logError('maquinas:error_cargar_catalogo', { error: this.error })
      } finally {
        this.cargando = false
      }
    },

    async listarMaquinasInferidas(): Promise<void> {
      this.cargandoInferidas = true
      this.error = null
      try {
        this.maquinasInferidas = await listarCargasInferidas()
        logDebug('maquinas:inferidas_cargadas', { total: this.maquinasInferidas.length })
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar máquinas inferidas'
        logError('maquinas:error_cargar_inferidas', { error: this.error })
      } finally {
        this.cargandoInferidas = false
      }
    },

    /**
     * Confirma una firma INFERIDA (#208) y da de alta la máquina asociada.
     *
     * Orden: 1) POST firma/confirmar (el backend la pasa a CONFIRMADA; un 200 también cuenta si ya
     * estaba confirmada). 2) Crear la máquina en el dispositivo de la carga. 3) Si el operador
     * calibró el umbral, PATCH de la máquina. Si el paso 1 falla, no se crea nada. Si falla el 2 o
     * el 3, la firma ya quedó confirmada y se lanza `ErrorMaquinaNoCreada`.
     */
    async confirmarMaquinaInferida(
      cargaId: string,
      payload: { nombre: string; umbral_marcha_w?: number; ajuste?: ConfirmarFirmaRequest },
    ): Promise<Maquina> {
      this.guardando = true
      this.error = null
      try {
        const carga = await confirmarFirmaCarga(cargaId, payload.ajuste)
        this.maquinasInferidas = this.maquinasInferidas.filter((c) => c.id !== cargaId)
        logDebug('maquinas:firma_confirmada', { cargaId })

        try {
          let maquina = await crearMaquinaService({
            nombre: payload.nombre,
            dispositivo_id: carga.dispositivo_id,
          })
          if (payload.umbral_marcha_w !== undefined) {
            maquina = await actualizarMaquinaService(maquina.id, {
              umbral_marcha_w: payload.umbral_marcha_w,
            })
          }
          this.maquinas.push(maquina)
          logDebug('maquinas:inferida_confirmada', { id: maquina.id, nombre: maquina.nombre })
          return maquina
        } catch (e) {
          logError('maquinas:error_maquina_tras_firma', {
            cargaId,
            error: e instanceof Error ? e.message : String(e),
          })
          throw new ErrorMaquinaNoCreada(
            'La firma quedó confirmada, pero no se pudo crear la máquina. Dala de alta desde «Nueva máquina».',
          )
        }
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al confirmar máquina inferida'
        logError('maquinas:error_confirmar_inferida', { error: this.error, cargaId })
        throw e
      } finally {
        this.guardando = false
      }
    },

    async crearMaquina(payload: MaquinaCreate): Promise<Maquina> {
      this.guardando = true
      this.error = null
      try {
        const nueva = await crearMaquinaService(payload)
        this.maquinas.push(nueva)
        logDebug('maquinas:creada', { id: nueva.id, nombre: nueva.nombre })
        return nueva
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al crear máquina'
        logError('maquinas:error_crear', { error: this.error })
        throw e
      } finally {
        this.guardando = false
      }
    },

    async actualizarMaquina(id: string, payload: MaquinaUpdate): Promise<Maquina> {
      this.guardando = true
      this.error = null
      try {
        const actualizada = await actualizarMaquinaService(id, payload)
        const idx = this.maquinas.findIndex((m) => m.id === id)
        if (idx !== -1) {
          this.maquinas[idx] = actualizada
        }
        logDebug('maquinas:actualizada', { id, nombre: actualizada.nombre })
        return actualizada
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al actualizar máquina'
        logError('maquinas:error_actualizar', { error: this.error, id })
        throw e
      } finally {
        this.guardando = false
      }
    },

    async obtenerHistograma(maquinaId: string, dias?: number): Promise<HistogramaPotencia> {
      return obtenerHistogramaService(maquinaId, dias)
    },
  },
})

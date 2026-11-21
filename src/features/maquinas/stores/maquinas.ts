import { defineStore } from 'pinia'
import {
  actualizarMaquina as actualizarMaquinaService,
  crearMaquina as crearMaquinaService,
  listarMaquinas as listarMaquinasService,
  listarMaquinasInferidas as listarMaquinasInferidasService,
  obtenerHistograma as obtenerHistogramaService,
} from '@/core/services/maquinasService'
import type {
  HistogramaPotencia,
  Maquina,
  MaquinaCreate,
  MaquinaInferida,
  MaquinaUpdate,
} from '@/core/types/maquina'
import { logDebug, logError } from '@/shared/utils/logger'

export const useMaquinasStore = defineStore('maquinas', {
  state: () => ({
    maquinas: [] as Maquina[],
    maquinasInferidas: [] as MaquinaInferida[],
    cargando: false,
    cargandoInferidas: false,
    guardando: false,
    error: null as string | null,
  }),
  getters: {
    tieneMaquinas: (state): boolean => state.maquinas.length > 0,
    tieneMaquinasInferidas: (state): boolean => state.maquinasInferidas.length > 0,
  },
  actions: {
    async listarMaquinas(): Promise<void> {
      this.cargando = true
      this.error = null
      try {
        this.maquinas = await listarMaquinasService()
        logDebug('maquinas:catalogo_cargado', { total: this.maquinas.length })
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar máquinas'
        logError('maquinas:error_cargar_catalogo', { error: this.error })
      } finally {
        this.cargando = false
      }
    },

    async listarMaquinasInferidas(): Promise<void> {
      this.cargandoInferidas = true
      this.error = null
      try {
        this.maquinasInferidas = await listarMaquinasInferidasService()
        logDebug('maquinas:inferidas_cargadas', { total: this.maquinasInferidas.length })
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar máquinas inferidas'
        logError('maquinas:error_cargar_inferidas', { error: this.error })
      } finally {
        this.cargandoInferidas = false
      }
    },

    async confirmarMaquinaInferida(
      maquinaInferidaId: string,
      payload: { nombre: string; umbral_marcha_w?: number },
    ): Promise<Maquina> {
      this.guardando = true
      this.error = null
      try {
        const confirmada = await actualizarMaquinaService(maquinaInferidaId, {
          nombre: payload.nombre,
          umbral_marcha_w: payload.umbral_marcha_w,
        })
        this.maquinasInferidas = this.maquinasInferidas.filter((m) => m.id !== maquinaInferidaId)
        const idx = this.maquinas.findIndex((m) => m.id === maquinaInferidaId)
        if (idx !== -1) {
          this.maquinas[idx] = confirmada
        } else {
          this.maquinas.push(confirmada)
        }
        logDebug('maquinas:inferida_confirmada', {
          id: confirmada.id,
          nombre: confirmada.nombre,
        })
        return confirmada
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al confirmar máquina inferida'
        logError('maquinas:error_confirmar_inferida', { error: this.error, id: maquinaInferidaId })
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

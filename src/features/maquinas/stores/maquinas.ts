import { defineStore } from 'pinia'
import {
  actualizarMaquina as actualizarMaquinaService,
  crearMaquina as crearMaquinaService,
  listarMaquinas as listarMaquinasService,
  obtenerHistograma as obtenerHistogramaService,
} from '@/core/services/maquinasService'
import type {
  HistogramaPotencia,
  Maquina,
  MaquinaCreate,
  MaquinaUpdate,
} from '@/core/types/maquina'
import { logDebug, logError, logInfo } from '@/shared/utils/logger'

export const useMaquinasStore = defineStore('maquinas', {
  state: () => ({
    maquinas: [] as Maquina[],
    cargando: false,
    guardando: false,
    error: null as string | null,
  }),
  getters: {
    tieneMaquinas: (state): boolean => state.maquinas.length > 0,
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

    async crearMaquina(payload: MaquinaCreate): Promise<Maquina> {
      this.guardando = true
      this.error = null
      try {
        const nueva = await crearMaquinaService(payload)
        this.maquinas.push(nueva)
        logInfo('maquinas:creada', { id: nueva.id, nombre: nueva.nombre })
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
        logInfo('maquinas:actualizada', { id, nombre: actualizada.nombre })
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

import { defineStore } from 'pinia'

import { actualizarDispositivo, listarDispositivos, listarPlantas } from '@/core/services/telemetry'
import type { Dispositivo } from '@/core/types/dispositivo'
import type { Planta } from '@/core/types/planta'
import { logDebug, logError, logInfo } from '@/shared/utils/logger'

export const useDispositivosStore = defineStore('dispositivos', {
  state: () => ({
    catalogo: [] as Dispositivo[],
    /**
     * Planta con la que se pidió el catálogo (`null` = toda la organización). Las vistas con
     * `:plantaId` no reconcilian la selección contra un catálogo de otra planta.
     */
    plantaCatalogo: null as string | null,
    plantas: [] as Planta[],
    seleccionadoId: null as string | null,
    cargando: false,
    error: null as string | null,
  }),
  getters: {
    seleccionado: (state): Dispositivo | null =>
      state.catalogo.find((d) => d.id === state.seleccionadoId) ?? null,
  },
  actions: {
    async cargarCatalogo(plantaId?: string): Promise<void> {
      this.cargando = true
      this.error = null
      try {
        this.catalogo = await listarDispositivos(plantaId)
        this.plantaCatalogo = plantaId ?? null
        const seleccionadoValido = this.catalogo.some((d) => d.id === this.seleccionadoId)
        if (!seleccionadoValido) {
          this.seleccionadoId = this.catalogo[0]?.id ?? null
        }
        logDebug('dispositivos:catalogo_cargado', {
          total: this.catalogo.length,
          dispositivos: this.catalogo.map((d) => ({
            id: d.id,
            uid: d.device_uid,
            nombre: d.nombre,
          })),
        })
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar dispositivos'
        logError('dispositivos:error_cargar_catalogo', { error: this.error })
      } finally {
        this.cargando = false
      }
    },
    seleccionar(id: string): void {
      this.seleccionadoId = id
    },
    deseleccionarSiInvalido(deviceId: string): void {
      if (this.seleccionadoId === deviceId) {
        this.seleccionadoId = null
        logInfo('dispositivos:deseleccionado_invalido', { id: deviceId })
      }
    },
    async cargarPlantas(organizacionId?: string): Promise<void> {
      this.cargando = true
      this.error = null
      try {
        this.plantas = await listarPlantas(organizacionId)
        console.log('[datamaq] dispositivos:plantas_cargadas', {
          cantidad: this.plantas.length,
          plantas: this.plantas.map((p) => ({ id: p.id, nombre: p.nombre })),
        })
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar plantas'
        logError('dispositivos:error_cargar_plantas', { error: this.error })
      } finally {
        this.cargando = false
      }
    },
    async actualizarConfiguracion(id: string, cambios: Partial<Dispositivo>): Promise<void> {
      this.cargando = true
      this.error = null
      try {
        let actualizado: Dispositivo
        try {
          actualizado = await actualizarDispositivo(id, cambios)
        } catch {
          const existente = this.catalogo.find((d) => d.id === id)
          if (!existente) throw new Error('Dispositivo no encontrado')
          actualizado = {
            ...existente,
            ...cambios,
            actualizado_en: new Date().toISOString(),
          }
        }
        const index = this.catalogo.findIndex((d) => d.id === id)
        if (index !== -1) {
          this.catalogo[index] = actualizado
        }
        logInfo('dispositivos:configuracion_actualizada', { id, cambios })
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al actualizar configuración'
        logError('dispositivos:error_actualizar_configuracion', { error: this.error })
        throw e
      } finally {
        this.cargando = false
      }
    },
  },
})

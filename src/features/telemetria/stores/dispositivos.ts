import { defineStore } from 'pinia'

import { listarDispositivos, listarPlantas } from '@/core/services/telemetry'
import type { Dispositivo } from '@/core/types/dispositivo'
import type { Planta } from '@/core/types/planta'

export const useDispositivosStore = defineStore('dispositivos', {
  state: () => ({
    catalogo: [] as Dispositivo[],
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
        if (this.seleccionadoId === null && this.catalogo.length > 0) {
          this.seleccionadoId = this.catalogo[0]?.id ?? null
        }
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar dispositivos'
      } finally {
        this.cargando = false
      }
    },
    seleccionar(id: string): void {
      this.seleccionadoId = id
    },
    async cargarPlantas(organizacionId?: string): Promise<void> {
      this.cargando = true
      this.error = null
      try {
        this.plantas = await listarPlantas(organizacionId)
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar plantas'
      } finally {
        this.cargando = false
      }
    },
  },
})

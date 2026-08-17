import { defineStore } from 'pinia'

import { listarAlertas, resolverAlerta } from '@/core/services/telemetry'
import type { Alerta } from '@/core/types/alerta'

export const useAlertasStore = defineStore('alertas', {
  state: () => ({
    items: [] as Alerta[],
    cargando: false,
    error: null as string | null,
  }),
  actions: {
    async cargar(deviceId?: string, soloAbiertas = false): Promise<void> {
      this.cargando = true
      this.error = null
      try {
        this.items = await listarAlertas({ deviceId, soloAbiertas })
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar alertas'
      } finally {
        this.cargando = false
      }
    },
    async resolver(id: number): Promise<void> {
      this.cargando = true
      this.error = null
      try {
        const actualizada = await resolverAlerta(id)
        this.items = this.items.map((a) => (a.id === id ? actualizada : a))
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al resolver alerta'
      } finally {
        this.cargando = false
      }
    },
  },
})

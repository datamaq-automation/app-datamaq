import { defineStore } from 'pinia'

import { listarAlertas, resolverAlerta } from '@/core/services/telemetry'
import type { Alerta } from '@/core/types/alerta'

export const useAlertasStore = defineStore('alertas', {
  state: () => ({
    items: [] as Alerta[],
    cargando: false,
    error: null as string | null,
  }),
  getters: {
    abiertas: (state): Alerta[] => state.items.filter((a) => !a.esta_resuelta),
  },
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
    aplicarAlertaEnVivo(alerta: Alerta): void {
      const indice = this.items.findIndex((a) => a.id === alerta.id)
      if (indice >= 0) {
        this.items[indice] = alerta
      } else {
        this.items.unshift(alerta)
      }
    },
    async resolver(id: number, observaciones?: string): Promise<void> {
      this.cargando = true
      this.error = null
      try {
        const actualizada =
          observaciones !== undefined
            ? await resolverAlerta(id, observaciones)
            : await resolverAlerta(id)
        this.items = this.items.map((a) => (a.id === id ? actualizada : a))
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al resolver alerta'
      } finally {
        this.cargando = false
      }
    },
  },
})

import { defineStore } from 'pinia'

import { obtenerAreasPlanta, obtenerNodosUnifilar } from '@/core/services/telemetry'
import type { Dispositivo } from '@/core/types/dispositivo'
import type { AreaPlanta } from '@/core/types/plantaAreas'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { logError } from '@/shared/utils/logger'

export const useJerarquiaDispositivosStore = defineStore('jerarquiaDispositivos', {
  state: () => ({
    areas: [] as AreaPlanta[],
    nodos: [] as NodoUnifilar[],
    /** `planta_id` real devuelto por `GET /unifilar` — lo exige la ruta de telemetría por nodo. */
    plantaId: null as string | null,
    cargando: false,
    error: null as string | null,
  }),
  getters: {
    /** Dispositivos de un área (o sin asignar, si `areaId` es `null`/`undefined`). */
    dispositivosPorArea:
      () =>
      (areaId: string | null | undefined): Dispositivo[] => {
        const catalogo = useDispositivosStore().catalogo
        return catalogo.filter((d) => (d.area_id ?? null) === (areaId ?? null))
      },
    /** Nombre legible de un nodo unifilar, o el propio id si no se encuentra. */
    nombreNodo:
      (state) =>
      (nodoId: string): string =>
        state.nodos.find((n) => n.id === nodoId)?.nombre ?? nodoId,
    /** Dispositivos de un área agrupados por su nodo unifilar (alimentador) propio. */
    dispositivosPorNodo:
      () =>
      (areaId: string | null | undefined, nodoId: string | null | undefined): Dispositivo[] => {
        const catalogo = useDispositivosStore().catalogo
        return catalogo.filter(
          (d) =>
            (d.area_id ?? null) === (areaId ?? null) &&
            (d.nodo_unifilar_id ?? null) === (nodoId ?? null),
        )
      },
  },
  actions: {
    async cargarJerarquia(plantaId?: string): Promise<void> {
      this.cargando = true
      this.error = null
      try {
        const [areasResp, unifilarResp] = await Promise.all([
          obtenerAreasPlanta(plantaId),
          obtenerNodosUnifilar(plantaId),
        ])
        this.areas = areasResp.areas
        this.nodos = unifilarResp.nodos
        this.plantaId = unifilarResp.planta_id
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Error al cargar la jerarquía de planta'
        logError('jerarquia_dispositivos:error_cargar', { error: this.error })
      } finally {
        this.cargando = false
      }
    },
  },
})

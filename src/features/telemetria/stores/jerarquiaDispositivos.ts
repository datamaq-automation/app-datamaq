import { defineStore } from 'pinia'

import { ApiError } from '@/core/http/client'
import { obtenerAreasPlanta, obtenerNodosUnifilar } from '@/core/services/telemetry'
import type { Dispositivo } from '@/core/types/dispositivo'
import type { AreaPlanta } from '@/core/types/plantaAreas'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { logDebug, logError, logWarn } from '@/shared/utils/logger'

export const useJerarquiaDispositivosStore = defineStore('jerarquiaDispositivos', {
  state: () => ({
    areas: [] as AreaPlanta[],
    nodos: [] as NodoUnifilar[],
    /** `planta_id` real devuelto por `GET /unifilar` — lo exige la ruta de telemetría por nodo. */
    plantaId: null as string | null,
    cargando: false,
    error: null as string | null,
    sinPlantasConfiguradas: false,
    /**
     * Se pidió una planta concreta y el backend respondió 404 `planta_no_encontrada` (ajena o
     * inexistente): la vista redirige a la planta activa. No es lo mismo que "sin plantas".
     */
    plantaNoPermitida: false,
    /** Token de secuencia: con cambios de planta rápidos, una respuesta tardía no pisa la vigente. */
    _secuencia: 0,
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
      const solicitudId = ++this._secuencia
      this.cargando = true
      this.error = null
      this.sinPlantasConfiguradas = false
      this.plantaNoPermitida = false
      try {
        const [areasResp, unifilarResp] = await Promise.all([
          obtenerAreasPlanta(plantaId),
          obtenerNodosUnifilar(plantaId),
        ])
        if (solicitudId !== this._secuencia) return
        this.areas = areasResp.areas
        this.nodos = unifilarResp.nodos
        this.plantaId = unifilarResp.planta_id
        logDebug('jerarquia_dispositivos:planta_cargada', {
          plantaSolicitada: plantaId ?? '(activa)',
          plantaId: this.plantaId,
          nodosEnPlanta: this.nodos.length,
          nodosRaiz: this.nodos.filter((n) => !n.parent_id).length,
        })
      } catch (e) {
        if (solicitudId !== this._secuencia) return
        const mensaje = e instanceof Error ? e.message : 'Error al cargar la jerarquía de planta'
        const es404 = e instanceof ApiError && e.status === 404
        if (es404 && plantaId) {
          this.plantaNoPermitida = true
          logWarn('jerarquia_dispositivos:planta_no_permitida', { planta: plantaId })
          return
        }
        const esSinPlantas = es404 || mensaje.toLowerCase().includes('no se encontraron plantas')

        if (esSinPlantas) {
          this.sinPlantasConfiguradas = true
          this.error = null
          logWarn('jerarquia_dispositivos:sin_plantas', { detalle: mensaje })
        } else {
          this.error = mensaje
          logError('jerarquia_dispositivos:error_cargar', { error: this.error })
        }
      } finally {
        if (solicitudId === this._secuencia) this.cargando = false
      }
    },
  },
})

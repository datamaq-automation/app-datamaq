import { computed, watch, type Ref } from 'vue'

import { construirArbolUnifilar, obtenerNodoMTCercaAcometida } from '@/core/dominio/arbolUnifilar'
import type { Dispositivo } from '@/core/types/dispositivo'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import { logDebug } from '@/shared/utils/logger'

interface OpcionesReconciliacionDashboard {
  /** Sin selección, se abre el primer equipo del catálogo y no el nodo de la acometida. */
  inicioEnEquipo?: () => boolean
  plantaIdReal: Ref<string | null>
  dispositivoSeleccionadoId: Ref<string | null>
  nodoSeleccionadoId: Ref<string | null>
  dispositivosCatalogo: () => Dispositivo[]
  dispositivosPlantaCatalogo: () => string | null
  dispositivoStoreSeleccionadoId: () => string | null
  jerarquiaNodos: () => NodoUnifilar[]
  jerarquiaPlantaId: () => string | null
  resumenDispositivosIds: () => string[] | undefined
  seleccionarDispositivo: (id: string) => void
  seleccionarDispositivoEnUrl: (id: string, opts?: { reemplazar?: boolean }) => void
  seleccionarNodo: (id: string) => void
}

/**
 * Coordina la reconciliación entre ruta, catálogo de dispositivos y auto-selección de nodo MT
 * en `DashboardView`.
 */
export function useDashboardReconciliacion(opts: OpcionesReconciliacionDashboard): void {
  const dispositivoDelNodo = computed(() => {
    if (!opts.nodoSeleccionadoId.value) return null
    const dispositivosIds = opts.resumenDispositivosIds() ?? []
    if (dispositivosIds.length !== 1) return null
    return dispositivosIds[0]
  })

  watch(
    () => dispositivoDelNodo.value,
    (dispositivoId) => {
      if (dispositivoId && dispositivoId !== opts.dispositivoStoreSeleccionadoId()) {
        logDebug('dashboard:nodo_seleccion_auto_dispositivo', {
          nodo: opts.nodoSeleccionadoId.value,
          dispositivoDelNodo: dispositivoId,
        })
        opts.seleccionarDispositivo(dispositivoId)
      }
    },
  )

  watch(
    [
      opts.dispositivosCatalogo,
      opts.dispositivosPlantaCatalogo,
      opts.plantaIdReal,
      opts.dispositivoSeleccionadoId,
      opts.nodoSeleccionadoId,
    ],
    ([catalogo, plantaCatalogo, planta, idUrl, nodoId]) => {
      if (nodoId) {
        logDebug('dashboard:modo_nodo_activo', { nodo: nodoId })
        return
      }
      if (!planta || plantaCatalogo !== planta || catalogo.length === 0) return
      const urlValida = !!idUrl && catalogo.some((d) => d.id === idUrl)
      if (urlValida && idUrl !== opts.dispositivoStoreSeleccionadoId()) {
        logDebug('dashboard:sincronizar_url_a_store', { dispositivo: idUrl })
        opts.seleccionarDispositivo(idUrl)
        return
      }
      const seleccionadoId = opts.dispositivoStoreSeleccionadoId()
      if (!urlValida && seleccionadoId && seleccionadoId !== idUrl) {
        logDebug('dashboard:sincronizar_store_a_url', { dispositivo: seleccionadoId })
        opts.seleccionarDispositivoEnUrl(seleccionadoId, { reemplazar: true })
      }
    },
    { immediate: true },
  )

  const arbolUnifilar = computed(() =>
    construirArbolUnifilar(opts.jerarquiaNodos(), opts.dispositivosCatalogo()),
  )

  watch(
    [arbolUnifilar, opts.plantaIdReal, opts.dispositivoSeleccionadoId, opts.nodoSeleccionadoId],
    ([arbol, planta, dispositivo, nodo]) => {
      if (opts.inicioEnEquipo?.()) return
      if (dispositivo || nodo || !planta || !arbol.raices.length) return
      if (opts.jerarquiaPlantaId() !== planta) {
        logDebug('dashboard:auto_seleccionar_nodo_mt_esperando_planta', {
          plantaEnRuta: planta,
          plantaEnJerarquia: opts.jerarquiaPlantaId(),
        })
        return
      }

      const nodoMT = obtenerNodoMTCercaAcometida(arbol)
      if (nodoMT) {
        logDebug('dashboard:auto_seleccionar_nodo_mt', { nodoMt: nodoMT.id, planta })
        opts.seleccionarNodo(nodoMT.id)
      }
    },
    { immediate: true },
  )
}

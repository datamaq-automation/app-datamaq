import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { logWarn } from '@/shared/utils/logger'

interface OpcionesSeleccion {
  /** `replace` en vez de `push`: para defaults y canonicalización, que no son una navegación del usuario. */
  reemplazar?: boolean
}

/**
 * Planta y selección de dispositivo/nodo como parámetros de ruta
 * (`/plantas/:plantaId/dispositivos/:dispositivoId`, `/plantas/:plantaId/nodos/:nodoId`), no un
 * `ref` local. Es la única pieza que navega por esto — así cualquier componente (árbol, diagrama,
 * lo que venga) puede disparar una selección sin conocer a los demás ni a `DashboardView`.
 *
 * Nodo y dispositivo son rutas distintas: la exclusión mutua la garantiza la estructura. Cambiar
 * de selección es navegar a otro recurso (`push`, ◀ vuelve al anterior); la query de vista
 * (`periodo`, `conta`, `visualizacion`) se conserva. Los enlaces viejos con `?dispositivo=`/`?nodo=`
 * los traduce `app/router/rutasLegadas.ts`.
 */
export function useSeleccionTelemetria() {
  const route = useRoute()
  const router = useRouter()

  function param(clave: string): string | null {
    const valor = route.params[clave]
    return typeof valor === 'string' && valor !== '' ? valor : null
  }

  const plantaId = computed(() => param('plantaId'))
  const dispositivoSeleccionadoId = computed(() => param('dispositivoId'))
  const nodoSeleccionadoId = computed(() => param('nodoId'))

  function navegar(name: string, params: Record<string, string>, reemplazar = false): void {
    if (!plantaId.value) {
      logWarn('seleccion:sin_planta_en_ruta', { ruta: String(route.name ?? '') })
      return
    }
    const destino = { name, params: { plantaId: plantaId.value, ...params }, query: route.query }
    void (reemplazar ? router.replace(destino) : router.push(destino))
  }

  function seleccionarDispositivo(id: string, opciones: OpcionesSeleccion = {}): void {
    if (id === dispositivoSeleccionadoId.value) return
    const enCargas = route.name === 'cargas' || route.name === 'cargas-planta'
    navegar(
      enCargas ? 'cargas' : 'dashboard-dispositivo',
      { dispositivoId: id },
      opciones.reemplazar,
    )
  }

  function seleccionarNodo(nodoId: string): void {
    if (nodoId === nodoSeleccionadoId.value) return
    navegar('dashboard-nodo', { nodoId })
  }

  return {
    plantaId,
    dispositivoSeleccionadoId,
    nodoSeleccionadoId,
    seleccionarDispositivo,
    seleccionarNodo,
  }
}

import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

/**
 * Selección de dispositivo/nodo vía query param (`?dispositivo=` / `?nodo=`), no un `ref` local.
 * Es la única pieza que toca el router para esto — así cualquier componente (árbol, diagrama,
 * lo que venga) puede disparar una selección sin conocer a los demás ni a `DashboardView`.
 *
 * Exclusión mutua: elegir uno limpia el otro del query. Si por una URL vieja o editada a mano
 * quedan los dos presentes a la vez, `nodo` gana (mismo criterio que ya aplicaba el código
 * anterior) y se normaliza la URL sacando `dispositivo`.
 */
export function useSeleccionTelemetria() {
  const route = useRoute()
  const router = useRouter()

  const dispositivoSeleccionadoId = computed<string | null>(() =>
    typeof route.query.dispositivo === 'string' ? route.query.dispositivo : null,
  )

  const nodoSeleccionadoId = computed<string | null>(() =>
    typeof route.query.nodo === 'string' ? route.query.nodo : null,
  )

  function seleccionarDispositivo(id: string): void {
    const query = { ...route.query }
    delete query.nodo
    query.dispositivo = id
    void router.replace({ query })
  }

  function seleccionarNodo(nodoId: string): void {
    const query = { ...route.query }
    delete query.dispositivo
    query.nodo = nodoId
    void router.replace({ query })
  }

  watch(
    () => [route.query.dispositivo, route.query.nodo] as const,
    ([dispositivo, nodo]) => {
      if (typeof dispositivo === 'string' && typeof nodo === 'string') {
        const query = { ...route.query }
        delete query.dispositivo
        void router.replace({ query })
      }
    },
    { immediate: true },
  )

  return {
    dispositivoSeleccionadoId,
    nodoSeleccionadoId,
    seleccionarDispositivo,
    seleccionarNodo,
  }
}

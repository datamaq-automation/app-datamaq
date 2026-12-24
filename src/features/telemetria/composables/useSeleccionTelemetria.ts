import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { logWarn } from '@/shared/utils/logger'
import {
  DELAY_AVISO_REDIRECCION_MS,
  useAvisoRedireccion,
} from '@/shared/composables/useAvisoRedireccion'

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
  const dispositivos = useDispositivosStore()
  const { mostrar: mostrarAviso, limpiar: limpiarAviso } = useAvisoRedireccion()

  function param(clave: string): string | null {
    const valor = route.params[clave]
    return typeof valor === 'string' && valor !== '' ? valor : null
  }

  /** `:plantaId` tal como viene en la URL: slug o UUID (`specs/done/slugs-legibles-en-url.md`). */
  const plantaId = computed(() => param('plantaId'))
  /** Planta resuelta contra el catálogo cargado, o `null` si todavía no se pudo resolver. */
  const plantaActiva = computed(() =>
    plantaId.value ? dispositivos.plantaPorSlugOId(plantaId.value) : null,
  )
  /** UUID real de la planta, para pasar a los composables que hablan con el backend. */
  const plantaIdReal = computed(() => plantaActiva.value?.id ?? plantaId.value)
  const dispositivoSeleccionadoId = computed(() => param('dispositivoId'))
  const nodoSeleccionadoId = computed(() => param('nodoId'))

  function navegar(name: string, params: Record<string, string>, reemplazar = false): void {
    if (!plantaId.value) {
      logWarn('seleccion:sin_planta_en_ruta', { ruta: String(route.name ?? '') })
      return
    }
    const destino = {
      name,
      params: { plantaId: plantaActiva.value?.slug ?? plantaId.value, ...params },
      query: { ...route.query },
    }
    void (reemplazar ? router.replace(destino) : router.push(destino))
  }

  function estaEnCargas(): boolean {
    return (
      route.name === 'cargas-dispositivo-analisis' ||
      route.name === 'cargas-planta-analisis' ||
      route.name === 'cargas-entrada-legacy'
    )
  }

  function seleccionarDispositivo(id: string, opciones: OpcionesSeleccion = {}): void {
    if (id === dispositivoSeleccionadoId.value) return
    const enCargas = estaEnCargas()
    navegar(
      enCargas ? 'cargas-dispositivo-analisis' : 'dashboard-dispositivo',
      { dispositivoId: id },
      opciones.reemplazar,
    )
  }

  function seleccionarNodo(nodoId: string): void {
    if (nodoId === nodoSeleccionadoId.value) return
    navegar('dashboard-nodo', { nodoId })
  }

  /**
   * La planta de la ruta es ajena o no existe (404 `planta_no_encontrada`): se avisa (sin
   * distinguir "no existe" de "es de otra organización", para no perder el aislamiento que ya da
   * el 404) y, tras un instante, se reemplaza por la entrada de la vista, que resuelve la planta
   * activa. La query de vista se conserva.
   */
  function irAPlantaActiva(): void {
    logWarn('seleccion:planta_no_permitida', { planta: plantaId.value ?? '' })
    const destino = {
      name: estaEnCargas() ? 'cargas-entrada-legacy' : 'dashboard',
      query: { ...route.query },
    }
    mostrarAviso('Esta planta no está disponible, te llevamos a tu planta activa')
    setTimeout(() => {
      limpiarAviso()
      void router.replace(destino)
    }, DELAY_AVISO_REDIRECCION_MS)
  }

  return {
    plantaId,
    plantaIdReal,
    dispositivoSeleccionadoId,
    nodoSeleccionadoId,
    seleccionarDispositivo,
    seleccionarNodo,
    irAPlantaActiva,
  }
}

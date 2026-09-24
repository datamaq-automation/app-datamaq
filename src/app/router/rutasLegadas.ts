import type { LocationQuery, LocationQueryRaw } from 'vue-router'

/** Página de entrada sin planta en el path (enlaces anteriores a `specs/planta-y-seleccion-en-path.md`). */
export type DestinoLegado = 'dashboard' | 'cargas' | 'unifilar'

export interface ContextoRutaLegada {
  /** Catálogo de toda la organización: permite ubicar la planta real de un `?dispositivo=`. */
  catalogo: ReadonlyArray<{ id: string; planta_id: string | null }>
  plantaActivaId: string | null
}

export interface RutaResuelta {
  name: string
  params: Record<string, string>
  query: LocationQueryRaw
}

/** Parámetros de selección que pasan al path; el resto de la query (periodo, conta…) se conserva. */
const CLAVES_SELECCION = ['dispositivo', 'dispositivos', 'nodo']

function texto(valor: LocationQuery[string] | undefined): string | null {
  return typeof valor === 'string' && valor !== '' ? valor : null
}

function queryDeVista(query: LocationQuery): LocationQueryRaw {
  const resto: LocationQueryRaw = { ...query }
  for (const clave of CLAVES_SELECCION) delete resto[clave]
  return resto
}

/**
 * Traduce una URL vieja (`/?dispositivo=`, `/?nodo=`, `/cargas?dispositivo=`, `/unifilar?nodo=`)
 * a la ruta con planta en el path. Un `?dispositivo=` va a la planta real del medidor; lo demás, a
 * la planta activa. `null` si no hay planta a la cual ir (organización sin plantas).
 */
export function resolverRutaLegada(
  destino: DestinoLegado,
  query: LocationQuery,
  ctx: ContextoRutaLegada,
): RutaResuelta | null {
  const vista = queryDeVista(query)
  const activa = ctx.plantaActivaId

  if (destino === 'unifilar') {
    const nodo = texto(query.nodo)
    return activa
      ? { name: 'unifilar', params: { plantaId: activa }, query: nodo ? { ...vista, nodo } : vista }
      : null
  }

  const nodo = texto(query.nodo)
  if (destino === 'dashboard' && nodo) {
    return activa
      ? { name: 'dashboard-nodo', params: { plantaId: activa, nodoId: nodo }, query: vista }
      : null
  }

  const idDispositivo = texto(query.dispositivo) ?? texto(query.dispositivos)
  const dispositivo = idDispositivo ? ctx.catalogo.find((d) => d.id === idDispositivo) : undefined
  if (dispositivo?.planta_id) {
    return {
      name: destino === 'cargas' ? 'cargas' : 'dashboard-dispositivo',
      params: { plantaId: dispositivo.planta_id, dispositivoId: dispositivo.id },
      query: vista,
    }
  }

  if (!activa) return null
  return {
    name: destino === 'cargas' ? 'cargas-planta' : 'planta',
    params: { plantaId: activa },
    query: vista,
  }
}

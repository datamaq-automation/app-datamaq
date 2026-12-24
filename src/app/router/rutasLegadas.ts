import type { LocationQuery, LocationQueryRaw } from 'vue-router'

/** Página de entrada sin planta en el path (enlaces anteriores a `specs/done/planta-y-seleccion-en-path.md`). */
export type DestinoLegado = 'dashboard' | 'cargas' | 'analisis-cargas' | 'maquinas' | 'unifilar'

export interface ContextoRutaLegada {
  /** Catálogo de toda la organización: permite ubicar la planta real de un `?dispositivo=`. */
  catalogo: ReadonlyArray<{ id: string; planta_id: string | null }>
  plantaActivaId: string | null
  /**
   * `slug` de una planta por UUID, si el catálogo de plantas ya cargó (`specs/done/slugs-legibles-en-url.md`).
   * Sin resolver (catálogo no cargado todavía) el path cae al UUID — sigue siendo válido como alias.
   */
  slugDePlanta?: (plantaId: string) => string | null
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
  const paramPlanta = (plantaId: string): string => ctx.slugDePlanta?.(plantaId) ?? plantaId

  if (destino === 'unifilar') {
    const nodo = texto(query.nodo)
    return activa
      ? {
          name: 'unifilar',
          params: { plantaId: paramPlanta(activa) },
          query: nodo ? { ...vista, nodo } : vista,
        }
      : null
  }

  const nodo = texto(query.nodo)
  if (destino === 'dashboard' && nodo) {
    return activa
      ? {
          name: 'dashboard-nodo',
          params: { plantaId: paramPlanta(activa), nodoId: nodo },
          query: vista,
        }
      : null
  }

  const idDispositivo = texto(query.dispositivo) ?? texto(query.dispositivos)
  const dispositivo = idDispositivo ? ctx.catalogo.find((d) => d.id === idDispositivo) : undefined
  if (dispositivo?.planta_id) {
    let name = 'dashboard-dispositivo'
    if (destino === 'cargas' || destino === 'analisis-cargas') {
      name = 'cargas-dispositivo-analisis'
    }
    return {
      name,
      params: { plantaId: paramPlanta(dispositivo.planta_id), dispositivoId: dispositivo.id },
      query: vista,
    }
  }

  if (!activa) return null
  let name = 'planta'
  if (destino === 'cargas' || destino === 'analisis-cargas') {
    name = 'cargas-planta-analisis'
  } else if (destino === 'maquinas') {
    name = 'maquinas-planta'
  }
  return {
    name,
    params: { plantaId: paramPlanta(activa) },
    query: vista,
  }
}

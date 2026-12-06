import type { ResumenProduccion } from '@/core/schemas/produccion'

const ZONA_POR_DEFECTO = 'America/Argentina/Buenos_Aires'
/** Una base más vieja que esto respecto del inicio del día suma producción de antes del día. */
const HOLGURA_BASE_MS = 15 * 60 * 1000

export function formatearUnidades(valor: number | null | undefined, unidad: string | null): string {
  if (valor === null || valor === undefined) return 'Sin datos'
  const numero = valor.toLocaleString('es-AR', { maximumFractionDigits: 2, useGrouping: 'always' })
  return unidad ? `${numero} ${unidad}` : numero
}

export function formatearMomento(iso: string, zona: string | null): string {
  const opciones: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }
  const fecha = new Date(iso)
  if (Number.isNaN(fecha.getTime())) return iso
  try {
    return fecha.toLocaleString('es-AR', { ...opciones, timeZone: zona ?? ZONA_POR_DEFECTO })
  } catch {
    // Zona que el navegador no reconoce.
    return fecha.toLocaleString('es-AR', { ...opciones, timeZone: ZONA_POR_DEFECTO })
  }
}

/** Momento de la lectura base si es muy anterior al día informado; si no, null. */
export function baseAtrasada(hoy: ResumenProduccion['hoy']): string | null {
  if (hoy?.unidades == null || !hoy.base_en || !hoy.desde) return null
  const atraso = Date.parse(hoy.desde) - Date.parse(hoy.base_en)
  return atraso > HOLGURA_BASE_MS ? hoy.base_en : null
}

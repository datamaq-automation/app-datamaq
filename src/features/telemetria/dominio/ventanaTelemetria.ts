import type { LecturaInstantanea } from '@/core/types/telemetria'

/** Origen de una lectura instantánea en memoria: sólo para distinguir en el gráfico. */
export type OrigenLectura = 'historico' | 'vivo'
export type LecturaConOrigen = LecturaInstantanea & { origen?: OrigenLectura }

/**
 * Descarta lecturas más viejas que `horas` respecto de `ahora` (por defecto, Date.now()).
 */
export function podarPorVentana(
  lecturas: LecturaConOrigen[],
  horas: number,
  ahora?: number,
): LecturaConOrigen[] {
  if (lecturas.length === 0) return []
  const maxTs = Math.max(...lecturas.map((l) => new Date(l.registrado_en).getTime()))
  const ahoraEfectivo =
    ahora !== undefined ? ahora : Date.now() - maxTs > 24 * 3_600_000 ? maxTs : Date.now()
  const corteMs = ahoraEfectivo - horas * 3_600_000
  return lecturas.filter((l) => new Date(l.registrado_en).getTime() >= corteMs)
}

/**
 * Fusiona una nueva lectura en tiempo real con el conjunto de lecturas existentes:
 * - Evita duplicados según timestamp `registrado_en`.
 * - Marca la nueva lectura con origen `'vivo'`.
 * - Ordena cronológicamente.
 * - Poda lecturas fuera de la ventana horaria activa.
 */
export function fusionarLecturaEnVivo(
  lecturas: LecturaConOrigen[],
  nueva: LecturaInstantanea,
  ventanaHoras: number,
  ahora?: number,
): LecturaConOrigen[] {
  if (!Array.isArray(lecturas) || lecturas.length === 0) {
    return [{ ...nueva, origen: 'vivo' as const }]
  }

  const existe = lecturas.some((i) => i.registrado_en === nueva.registrado_en)
  if (existe) {
    return lecturas
  }

  const combinadas = [...lecturas, { ...nueva, origen: 'vivo' as const }].sort(
    (a, b) => new Date(a.registrado_en).getTime() - new Date(b.registrado_en).getTime(),
  )

  return podarPorVentana(combinadas, ventanaHoras, ahora)
}

/**
 * Número máximo de lecturas a solicitar al backend para cubrir el span completo de la ventana:
 * - 15m / 2h / 24h → 500 puntos.
 * - Semana (168h) → 1000 puntos.
 */
export function limiteInstantaneasParaVentana(horas: number): number {
  return horas >= 168 ? 1000 : 500
}

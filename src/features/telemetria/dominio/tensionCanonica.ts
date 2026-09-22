/**
 * Reglas de magnitud canónica de tensión para nodos del unifilar.
 *
 * La única fuente de verdad es `magnitud_tension_canonica` del `NodoResumen`:
 * - `LINEA`: el nodo reporta tensiones compuestas (de línea a línea) V_RS / V_ST / V_TR, y el
 *   nominal aplicable es `tension_nominal_V` (p. ej. 13.2 kV).
 * - `FASE` (o ausente/null en backends anteriores): fase-neutro, nominal `tension_nominal_fase_V`.
 *
 * Prohibido inferir la magnitud desde `nivel_tension` (BT/MT): solo sirve como fallback visual del
 * badge cuando el campo canónico no existe todavía.
 */

export type MagnitudTension = 'LINEA' | 'FASE'

export const ETIQUETAS_LINEA = ['R-S', 'S-T', 'T-R'] as const
export const ETIQUETAS_FASE = ['R', 'S', 'T'] as const

/** Indica si el nodo reporta tensiones compuestas (secuencia directa R-S / S-T / T-R). */
export function esMagnitudLinea(magnitud: string | null | undefined): boolean {
  return magnitud === 'LINEA'
}

/**
 * Resuelve el nominal de tensión aplicable según la magnitud canónica:
 * `LINEA` → `tension_nominal_V`; en cualquier otro caso → `tension_nominal_fase_V`.
 */
export function resolverNominalAplicable(
  magnitud: MagnitudTension | null | undefined,
  tensionNominalV: number | null | undefined,
  tensionNominalFaseV: number | null | undefined,
): number | null {
  if (esMagnitudLinea(magnitud)) return tensionNominalV ?? null
  return tensionNominalFaseV ?? null
}

/** Etiquetas de las filas de tensión según la magnitud canónica. */
export function etiquetasTension(
  magnitud: MagnitudTension | null | undefined,
): readonly string[] {
  return esMagnitudLinea(magnitud) ? ETIQUETAS_LINEA : ETIQUETAS_FASE
}

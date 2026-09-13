/**
 * Deriva la configuración de fases con TI instalado (D-16) a partir del campo `fases_con_ti`
 * que ya expone el backend (SSOT) en el catálogo de dispositivos.
 *
 * No existe (ni debe agregarse) un valor `tipo_instalacion: "monofasico"` en el backend — el
 * vocabulario real es `3P4W | 3P3W | 1P2W | CONSUMO | GENERACION` y no distingue por sí solo
 * cuántas fases tienen TI instalado. Lo monofásico se deriva exclusivamente de que
 * `fases_con_ti` contenga una única fase (p. ej. "R").
 */

export type FaseLetra = 'R' | 'S' | 'T'

const FASES: readonly FaseLetra[] = ['R', 'S', 'T']

/**
 * Indica si una fase tiene Transformador de Corriente (TI) instalado según `fases_con_ti`.
 * Sin dato (`null`/`undefined`), se asume el fallback industrial trifásico completo.
 */
export function tieneTiInstalado(
  fasesConTi: string | null | undefined,
  faseLetra: FaseLetra,
): boolean {
  if (!fasesConTi) return true
  return fasesConTi.toUpperCase().includes(faseLetra)
}

/**
 * Lista las fases con TI instalado, en orden R-S-T.
 */
export function fasesInstaladas(fasesConTi: string | null | undefined): FaseLetra[] {
  return FASES.filter((f) => tieneTiInstalado(fasesConTi, f))
}

/**
 * Un medidor es monofásico (domiciliario) cuando tiene exactamente una fase con TI instalado.
 */
export function esInstalacionMonofasica(fasesConTi: string | null | undefined): boolean {
  return fasesInstaladas(fasesConTi).length === 1
}

/**
 * Reglas de cómputo y balance de energía importada, exportada y neta.
 */

/**
 * Calcula la energía neta (importada - exportada).
 * Si exportada es nula pero importada existe, se asume saldo importado puro.
 */
export function energiaNeta(
  importada: number | null | undefined,
  exportada: number | null | undefined,
): number | null {
  if (importada === null || importada === undefined || Number.isNaN(importada)) {
    return null
  }
  if (exportada === null || exportada === undefined || Number.isNaN(exportada)) {
    return importada
  }
  return importada - exportada
}

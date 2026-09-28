/**
 * Períodos con factura inmediatamente anterior y siguiente a `actual`, en orden cronológico. Solo
 * recorre períodos con factura: un mes sin factura (s/f) no tiene detalle que mostrar.
 */
export function vecinosPeriodo(
  periodos: readonly string[],
  actual: string,
): { anterior: string | null; siguiente: string | null } {
  const ordenados = [...periodos].sort()
  const indice = ordenados.indexOf(actual)
  if (indice === -1) return { anterior: null, siguiente: null }
  return {
    anterior: ordenados[indice - 1] ?? null,
    siguiente: ordenados[indice + 1] ?? null,
  }
}

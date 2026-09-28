/**
 * Serie mensual continua entre el primer y el último período ("YYYY-MM"), ambos inclusive. Un mes
 * sin elemento queda con `dato: null` para que el gráfico le reserve el slot y lo rotule en el eje:
 * un mes faltante no puede desaparecer comprimiendo el eje (se leería mal la tendencia).
 */
export function serieMensualContinua<T extends { periodo: string }>(
  elementos: readonly T[],
): { periodo: string; dato: T | null }[] {
  if (elementos.length === 0) return []

  const porPeriodo = new Map(elementos.map((e) => [e.periodo, e]))
  const periodos = [...porPeriodo.keys()].sort()
  const [anioInicio, mesInicio] = periodos[0]!.split('-').map(Number) as [number, number]
  const [anioFin, mesFin] = periodos[periodos.length - 1]!.split('-').map(Number) as [
    number,
    number,
  ]

  const serie: { periodo: string; dato: T | null }[] = []
  for (
    let indice = anioInicio * 12 + mesInicio - 1;
    indice <= anioFin * 12 + mesFin - 1;
    indice++
  ) {
    const periodo = `${Math.floor(indice / 12)}-${String((indice % 12) + 1).padStart(2, '0')}`
    serie.push({ periodo, dato: porPeriodo.get(periodo) ?? null })
  }
  return serie
}

/**
 * Reglas electrotécnicas de alimentadores, protecciones y aparamenta de corte.
 */

/**
 * Calcula el promedio aritmético de corriente eficaz en amperes para fases disponibles.
 */
export function promedioCorrienteFases(corrientes: (number | null | undefined)[]): number | null {
  const validas = corrientes.filter((c): c is number => typeof c === 'number' && !Number.isNaN(c))
  if (validas.length === 0) return null
  return validas.reduce((acc, v) => acc + v, 0) / validas.length
}

/**
 * Determina si existe condición de sobrecarga en un alimentador según su calibre nominal (In).
 */
export function haySobrecarga(
  corrientePromedioA: number | null | undefined,
  calibreInA: number,
  interruptorAbierto: boolean = false,
): boolean {
  if (interruptorAbierto) return false
  if (
    corrientePromedioA === null ||
    corrientePromedioA === undefined ||
    Number.isNaN(corrientePromedioA)
  ) {
    return false
  }
  return corrientePromedioA > calibreInA
}

/**
 * Regla de potencia activa ante estado de maniobra: interruptor abierto => 0 W.
 */
export function obtenerPotenciaActivaAlimentador(
  abierto: boolean,
  p: number | null | undefined,
): number | null {
  return abierto ? 0 : (p ?? null)
}

/**
 * Regla de potencia reactiva ante estado de maniobra: interruptor abierto => 0 VAR.
 */
export function obtenerPotenciaReactivaAlimentador(
  abierto: boolean,
  q: number | null | undefined,
): number | null {
  return abierto ? 0 : (q ?? null)
}

/**
 * Regla de factor de potencia ante estado de maniobra: interruptor abierto => 1.0 (neutro sin carga).
 */
export function obtenerFactorPotenciaAlimentador(
  abierto: boolean,
  fp: number | null | undefined,
): number | null {
  return abierto ? 1.0 : (fp ?? null)
}

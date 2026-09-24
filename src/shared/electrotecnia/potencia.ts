export const TENSION_NOMINAL_TRIFASICA_V = 380

export interface AnaliticaCompensacion {
  requiere_compensacion?: boolean | null
  banco_sugerido_kvar?: number | null
  potencia_reactiva_a_compensar_kvar?: number | null
}

export interface CompensacionDimensionada {
  tipo: 'banco' | 'qc'
  potenciaVAR: number
  potenciaKvar: number
}

/**
 * Calcula la potencia aparente vectorial S = sqrt(P^2 + Q^2).
 */
export function potenciaAparente(pActivaW: number, qReactivaVAR: number): number {
  return Math.sqrt(pActivaW * pActivaW + qReactivaVAR * qReactivaVAR)
}

/**
 * Calcula el porcentaje de carga nominal de un transformador de potencia en kVA.
 */
export function cargaTransformador(sVA: number, trafoKva: number): number {
  if (!trafoKva || trafoKva <= 0) return 0
  const sKva = sVA / 1000
  return (sKva / trafoKva) * 100
}

/**
 * Calcula el porcentaje de carga de la barra colectora según la corriente nominal admisible.
 */
export function corrienteBarra(
  sVA: number,
  inBarraA: number,
  vNominalV: number = TENSION_NOMINAL_TRIFASICA_V,
): number {
  if (!inBarraA || inBarraA <= 0) return 0
  const tension = vNominalV || TENSION_NOMINAL_TRIFASICA_V
  const iTotal = sVA / (Math.sqrt(3) * tension)
  return (iTotal / inBarraA) * 100
}

/**
 * Extrae y formatea el dimensionamiento de compensación reactiva calculado por el backend (SSOT).
 */
export function dimensionarBancoCapacitores(
  analitica: AnaliticaCompensacion | null | undefined,
): CompensacionDimensionada | null {
  if (!analitica?.requiere_compensacion) return null

  if (
    analitica.banco_sugerido_kvar !== null &&
    analitica.banco_sugerido_kvar !== undefined &&
    !Number.isNaN(analitica.banco_sugerido_kvar)
  ) {
    return {
      tipo: 'banco',
      potenciaVAR: analitica.banco_sugerido_kvar * 1000,
      potenciaKvar: analitica.banco_sugerido_kvar,
    }
  }

  if (
    analitica.potencia_reactiva_a_compensar_kvar !== null &&
    analitica.potencia_reactiva_a_compensar_kvar !== undefined &&
    !Number.isNaN(analitica.potencia_reactiva_a_compensar_kvar)
  ) {
    return {
      tipo: 'qc',
      potenciaVAR: analitica.potencia_reactiva_a_compensar_kvar * 1000,
      potenciaKvar: analitica.potencia_reactiva_a_compensar_kvar,
    }
  }

  return null
}

export type CaracterReactivo = 'inductivo' | 'capacitivo'

/**
 * Carácter de la carga con la convención de signos de carga del sistema (Q inductiva +,
 * capacitiva −): corriente en atraso = inductivo, en adelanto = capacitivo. Usa el ángulo φ si
 * existe (φ < 0 → inductivo) y si no el signo de Q. Bandas muertas (|φ| < 0,1°, |Q| < 10 var)
 * para no clasificar ruido alrededor de FP = 1.
 */
export function caracterReactivo(
  phiGrados: number | null | undefined,
  qVar: number | null | undefined,
): CaracterReactivo | null {
  if (phiGrados !== null && phiGrados !== undefined && !Number.isNaN(phiGrados)) {
    if (Math.abs(phiGrados) < 0.1) return null
    return phiGrados < 0 ? 'inductivo' : 'capacitivo'
  }
  if (qVar !== null && qVar !== undefined && !Number.isNaN(qVar)) {
    if (Math.abs(qVar) < 10) return null
    return qVar > 0 ? 'inductivo' : 'capacitivo'
  }
  return null
}

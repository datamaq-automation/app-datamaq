export type EstadoDemanda = 'exceso' | 'advertencia' | 'normal' | 'indeterminado'

export interface EvaluacionDemanda {
  estado: EstadoDemanda
  excesoKw: number
  porcentajeUso: number | null
}

/**
 * Evalúa el estado de demanda cuarto-horaria contrastando la potencia contratada contra la
 * demanda adquirida (máximo en bloques de 15 min).
 *
 * - Si falta contratada (<= 0 o null) o falta adquirida (null): 'indeterminado'.
 * - Si adquirida > contratada: 'exceso' (aplica penalización comercial según distribuidora).
 * - Si adquirida >= 90% contratada: 'advertencia' (cerca del límite comercial).
 * - Si adquirida < 90% contratada: 'normal'.
 */
export function evaluarEstadoDemanda(
  contratadaKw: number | null | undefined,
  adquiridaEnCursoKw: number | null | undefined,
): EvaluacionDemanda {
  if (
    contratadaKw == null ||
    contratadaKw <= 0 ||
    adquiridaEnCursoKw == null ||
    !Number.isFinite(contratadaKw) ||
    !Number.isFinite(adquiridaEnCursoKw)
  ) {
    return {
      estado: 'indeterminado',
      excesoKw: 0,
      porcentajeUso: null,
    }
  }

  const porcentajeUso = Number(((adquiridaEnCursoKw / contratadaKw) * 100).toFixed(1))

  if (adquiridaEnCursoKw > contratadaKw) {
    const excesoKw = Number((adquiridaEnCursoKw - contratadaKw).toFixed(2))
    return {
      estado: 'exceso',
      excesoKw,
      porcentajeUso,
    }
  }

  if (adquiridaEnCursoKw >= contratadaKw * 0.9) {
    return {
      estado: 'advertencia',
      excesoKw: 0,
      porcentajeUso,
    }
  }

  return {
    estado: 'normal',
    excesoKw: 0,
    porcentajeUso,
  }
}

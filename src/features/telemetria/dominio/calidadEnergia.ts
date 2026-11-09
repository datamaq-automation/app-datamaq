import {
  CORRIENTE_MINIMA_STANDBY_A,
  TENSION_MINIMA_STANDBY_V,
  UMBRAL_CRITICO_ALTO,
  UMBRAL_CRITICO_BAJO,
  UMBRAL_DESBALANCE_CORRIENTE_WARN,
  UMBRAL_DESBALANCE_VUR_CRIT,
  UMBRAL_DESBALANCE_VUR_WARN,
  UMBRAL_ENRE_MAX,
  UMBRAL_ENRE_MIN,
  UMBRAL_FP_ADVERTENCIA,
  UMBRAL_FP_OPTIMO,
  UMBRAL_THD_V_MAX_PCT,
} from '@/features/telemetria/dominio/umbrales'

export type EstadoFactorPotencia = 'optimo' | 'advertencia' | 'critico' | 'vacio'
export type EstadoTension = 'optimo' | 'advertencia' | 'peligro' | 'vacio'
export type EstadoDesbalance = 'normal' | 'advertencia' | 'critico'
export type EstadoThd = 'optimo' | 'critico' | 'vacio'

/** Texto que acompaña a un THD_I que la app no puede presentar como representativo. */
export const MOTIVO_THD_I_NO_FIABLE = 'corriente baja: THD no representativo'

/** Texto cuando no llega ninguna medición de THD_I (no es un problema de fiabilidad). */
export const MOTIVO_THD_I_SIN_MEDICION = 'Sin medición'

export type PresentacionThdI =
  | { tipo: 'valor'; valorPct: number }
  | { tipo: 'sin_medicion'; motivo: string }
  | { tipo: 'sin_dato_fiable'; motivo: string; valorCrudoPct: number | null }

export const TOOLTIP_FP_OPTIMO = 'Conforme a Norma (Res. ENRE 628/2024)'
export const TOOLTIP_FP_ADVERTENCIA = 'Riesgo de penalización bajo Res. ENRE 628/2024'
export const TOOLTIP_FP_CRITICO = 'Incumplimiento crítico de factor de potencia'

export function obtenerTooltipFactorPotencia(estado: EstadoFactorPotencia): string | undefined {
  switch (estado) {
    case 'optimo':
      return TOOLTIP_FP_OPTIMO
    case 'advertencia':
      return TOOLTIP_FP_ADVERTENCIA
    case 'critico':
      return TOOLTIP_FP_CRITICO
    case 'vacio':
    default:
      return undefined
  }
}

/**
 * Clasifica el factor de potencia según la normativa ENRE o veredicto de backend.
 */
export function clasificarFactorPotencia(
  fp: number | null | undefined,
  estadoAnalitica?: string | null,
): EstadoFactorPotencia {
  if (estadoAnalitica) {
    switch (estadoAnalitica) {
      case 'OPTIMO':
        return 'optimo'
      case 'ADVERTENCIA':
        return 'advertencia'
      case 'PENALIZADO':
        return 'critico'
      case 'SIN_DATOS':
        return 'vacio'
    }
  }

  if (fp === null || fp === undefined || Number.isNaN(fp)) return 'vacio'
  if (fp >= UMBRAL_FP_OPTIMO) return 'optimo'
  if (fp >= UMBRAL_FP_ADVERTENCIA) return 'advertencia'
  return 'critico'
}

/**
 * Clasifica la tensión de fase según la banda contractual ENRE (+/-10%) y umbrales críticos.
 */
export function clasificarTension(voltaje: number | null | undefined): EstadoTension {
  if (voltaje === null || voltaje === undefined || Number.isNaN(voltaje)) return 'vacio'
  if (voltaje >= UMBRAL_ENRE_MIN && voltaje <= UMBRAL_ENRE_MAX) return 'optimo'
  if (
    (voltaje >= UMBRAL_CRITICO_BAJO && voltaje < UMBRAL_ENRE_MIN) ||
    (voltaje > UMBRAL_ENRE_MAX && voltaje <= UMBRAL_CRITICO_ALTO)
  ) {
    return 'advertencia'
  }
  return 'peligro'
}

/**
 * Clasifica el THD de tensión de una fase contra el límite de la ficha de distorsión armónica.
 */
export function clasificarThdTension(thdPct: number | null | undefined): EstadoThd {
  if (thdPct === null || thdPct === undefined || Number.isNaN(thdPct)) return 'vacio'
  return thdPct <= UMBRAL_THD_V_MAX_PCT ? 'optimo' : 'critico'
}

/**
 * Decide cómo mostrar el THD_I de una fase según la fiabilidad informada por el backend.
 * La app no calcula fiabilidad: solo interpreta `fiable`; null, undefined o false no se presentan
 * como valor principal.
 */
export function presentarThdI(
  thdIPct: number | null | undefined,
  fiable: boolean | null | undefined,
): PresentacionThdI {
  const valorValido = thdIPct !== null && thdIPct !== undefined && !Number.isNaN(thdIPct)
  if (fiable === true && valorValido) return { tipo: 'valor', valorPct: thdIPct }
  if (!valorValido) return { tipo: 'sin_medicion', motivo: MOTIVO_THD_I_SIN_MEDICION }
  return {
    tipo: 'sin_dato_fiable',
    motivo: MOTIVO_THD_I_NO_FIABLE,
    valorCrudoPct: valorValido ? thdIPct : null,
  }
}

/**
 * Clasifica el desbalance de tensión (VUR) según normas IEEE / NEMA MG-1.
 */
export function clasificarDesbalanceTension(vur: number | null | undefined): EstadoDesbalance {
  if (vur === null || vur === undefined || Number.isNaN(vur)) return 'normal'
  if (vur > UMBRAL_DESBALANCE_VUR_CRIT) return 'critico'
  if (vur > UMBRAL_DESBALANCE_VUR_WARN) return 'advertencia'
  return 'normal'
}

/**
 * Clasifica el desbalance de corriente en alimentadores.
 */
export function clasificarDesbalanceCorriente(
  desbalance: number | null | undefined,
): EstadoDesbalance {
  if (desbalance === null || desbalance === undefined || Number.isNaN(desbalance)) return 'normal'
  if (desbalance > UMBRAL_DESBALANCE_CORRIENTE_WARN) return 'advertencia'
  return 'normal'
}

/**
 * Evalúa si una fase está operando bajo condición de standby (tensión presente sin carga activa representativa).
 */
export function esCargaStandby(
  voltaje: number | null | undefined,
  corriente: number | null | undefined,
): boolean {
  return (
    voltaje !== null &&
    voltaje !== undefined &&
    !Number.isNaN(voltaje) &&
    voltaje > TENSION_MINIMA_STANDBY_V &&
    corriente !== null &&
    corriente !== undefined &&
    !Number.isNaN(corriente) &&
    corriente < CORRIENTE_MINIMA_STANDBY_A
  )
}

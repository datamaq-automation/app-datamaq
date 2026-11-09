/**
 * Constantes y umbrales normativos electrotécnicos (ENRE, IRAM, IEEE, NEMA).
 * Fuente Única de Verdad (SSOT) para toda la aplicación.
 */

import { UMBRAL_FP_OPTIMO } from '@/shared/electrotecnia/umbrales'

export { UMBRAL_FP_OPTIMO }

/**
 * Umbral de advertencia de Factor de Potencia por debajo del cual se considera crítico. Coincide
 * con el límite original de la Res. ENRE 184/2000, actualizado por el marco regulatorio vigente
 * (Res. ENRE 628/2024, ver `UMBRAL_FP_OPTIMO`) — se conserva como banda intermedia (advertencia).
 */
export const UMBRAL_FP_ADVERTENCIA = 0.85

/** Tensión nominal monofásica de fase a neutro (V_LN) en Argentina. */
export const TENSION_NOMINAL_MONOFASICA_V = 220.0

/** Tensión nominal trifásica de línea a línea (V_LL) en Argentina. */
export const TENSION_NOMINAL_TRIFASICA_V = 380.0

/** Frecuencia nominal de red en Argentina. */
export const FRECUENCIA_NOMINAL_HZ = 50.0

/** Límite inferior contractual ENRE (-10% de 220 V). */
export const UMBRAL_ENRE_MIN = 198.0

/** Límite superior contractual ENRE (+10% de 220 V). */
export const UMBRAL_ENRE_MAX = 242.0

/** Disparo crítico de subtensión severa. */
export const UMBRAL_CRITICO_BAJO = 190.0

/** Disparo crítico de sobretensión severa. */
export const UMBRAL_CRITICO_ALTO = 248.0

/** Límite normativo IEEE / NEMA de Voltage Unbalance Rate (VUR 2.0%). */
export const UMBRAL_DESBALANCE_VUR_WARN = 2.0

/** Límite crítico NEMA MG-1 de desbalance de tensión (3.0%), requiere desclasificación de motores. */
export const UMBRAL_DESBALANCE_VUR_CRIT = 3.0

/** Límite de THD de tensión por fase (ficha `distorsion-armonica` de criteriosNormativos, 5 %). */
export const UMBRAL_THD_V_MAX_PCT = 5.0

/** Límite de advertencia para desbalance de corriente en alimentadores trifásicos (10.0%). */
export const UMBRAL_DESBALANCE_CORRIENTE_WARN = 10.0

/** Tensión mínima para considerar equipo conectado antes de declarar standby. */
export const TENSION_MINIMA_STANDBY_V = 180.0

/** Umbral de corriente mínima por fase por debajo del cual se clasifica en standby. */
export const CORRIENTE_MINIMA_STANDBY_A = 3.0

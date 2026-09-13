/**
 * Umbral óptimo de Factor de Potencia. La Res. ENRE 184/2000 original fijaba 0.85 (ver
 * `UMBRAL_FP_ADVERTENCIA` en `features/telemetria/dominio/umbrales.ts`); el Programa para la
 * Mejora del Factor de Potencia (Res. ENRE 85/2024) lo elevó a este valor. Investigado y
 * corregido 2026-09-13 — la cita anterior atribuía 0.95 a la 184/2000 por error.
 */
export const UMBRAL_FP_OPTIMO = 0.95

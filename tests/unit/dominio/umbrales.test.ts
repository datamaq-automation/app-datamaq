import { describe, expect, it } from 'vitest'

import {
  CORRIENTE_MINIMA_STANDBY_A,
  FRECUENCIA_NOMINAL_HZ,
  TENSION_MINIMA_STANDBY_V,
  TENSION_NOMINAL_MONOFASICA_V,
  TENSION_NOMINAL_TRIFASICA_V,
  UMBRAL_CRITICO_ALTO,
  UMBRAL_CRITICO_BAJO,
  UMBRAL_DESBALANCE_CORRIENTE_WARN,
  UMBRAL_DESBALANCE_VUR_CRIT,
  UMBRAL_THD_V_MAX_PCT,
  UMBRAL_DESBALANCE_VUR_WARN,
  UMBRAL_ENRE_MAX,
  UMBRAL_ENRE_MIN,
  UMBRAL_FP_ADVERTENCIA,
  UMBRAL_FP_OPTIMO,
} from '@/features/telemetria/dominio/umbrales'

describe('features/telemetria/dominio/umbrales', () => {
  it('define los umbrales de factor de potencia según norma ENRE', () => {
    expect(UMBRAL_FP_OPTIMO).toBe(0.95)
    expect(UMBRAL_FP_ADVERTENCIA).toBe(0.85)
  })

  it('define las tensiones y frecuencias nominales reglamentarias', () => {
    expect(TENSION_NOMINAL_MONOFASICA_V).toBe(220.0)
    expect(TENSION_NOMINAL_TRIFASICA_V).toBe(380.0)
    expect(FRECUENCIA_NOMINAL_HZ).toBe(50.0)
  })

  it('define la banda contractual ENRE (-10% / +10%) y límites de disparo crítico', () => {
    expect(UMBRAL_ENRE_MIN).toBe(198.0)
    expect(UMBRAL_ENRE_MAX).toBe(242.0)
    expect(UMBRAL_CRITICO_BAJO).toBe(190.0)
    expect(UMBRAL_CRITICO_ALTO).toBe(248.0)
  })

  it('define los umbrales de desbalance de tensión y corriente', () => {
    expect(UMBRAL_DESBALANCE_VUR_WARN).toBe(2.0)
    expect(UMBRAL_DESBALANCE_VUR_CRIT).toBe(3.0)
    expect(UMBRAL_DESBALANCE_CORRIENTE_WARN).toBe(10.0)
  })

  it('define umbrales de detección de carga en standby', () => {
    expect(TENSION_MINIMA_STANDBY_V).toBe(180.0)
    expect(CORRIENTE_MINIMA_STANDBY_A).toBe(3.0)
  })

  it('define el límite de THD de tensión por fase (5 %)', () => {
    expect(UMBRAL_THD_V_MAX_PCT).toBe(5.0)
  })
})

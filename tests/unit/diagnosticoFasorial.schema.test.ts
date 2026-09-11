import { describe, expect, it } from 'vitest'

import { DiagnosticoFasorialSchema } from '@/core/schemas/diagnosticoFasorial'

describe('DiagnosticoFasorialSchema', () => {
  const payloadValido = {
    dispositivo_id: '3564-uid',
    secuencia_fases: 'DIRECTA',
    rotacion_correcta: true,
    fases: {
      R: {
        tension_v: 220.5,
        corriente_a: 5.2,
        potencia_activa_w: 1100.0,
        potencia_reactiva_var: 150.0,
        factor_potencia: 0.99,
        angulo_fasorial_grados: 7.8,
        tc_invertido_180: false,
      },
      S: {
        tension_v: 219.8,
        corriente_a: 4.8,
        potencia_activa_w: 1050.0,
        potencia_reactiva_var: -180.0,
        factor_potencia: 0.98,
        angulo_fasorial_grados: -129.5,
        tc_invertido_180: false,
      },
      T: {
        tension_v: 221.0,
        corriente_a: 5.0,
        potencia_activa_w: 1080.0,
        potencia_reactiva_var: 200.0,
        factor_potencia: 0.98,
        angulo_fasorial_grados: 122.1,
        tc_invertido_180: false,
      },
    },
    alertas_fasoriales: ['Secuencia de fases correcta (R-S-T)', 'Fase T: Polaridad de TC correcta'],
  }

  it('parsea correctamente un diagnóstico fasorial completo con secuencia directa', () => {
    const resultado = DiagnosticoFasorialSchema.parse(payloadValido)
    expect(resultado.dispositivo_id).toBe('3564-uid')
    expect(resultado.secuencia_fases).toBe('DIRECTA')
    expect(resultado.rotacion_correcta).toBe(true)
    expect(resultado.fases.R.tension_v).toBe(220.5)
    expect(resultado.fases.S.angulo_fasorial_grados).toBe(-129.5)
    expect(resultado.alertas_fasoriales).toHaveLength(2)
  })

  it('asigna valores por defecto a tc_invertido_180 y alertas_fasoriales cuando se omiten', () => {
    const payloadSinOpcionales = {
      dispositivo_id: 'dev-1',
      secuencia_fases: 'INVERSA',
      rotacion_correcta: false,
      fases: {
        R: {
          tension_v: 220,
          corriente_a: 5,
          potencia_activa_w: 1000,
          potencia_reactiva_var: 0,
          factor_potencia: 1,
          angulo_fasorial_grados: 0,
        },
        S: {
          tension_v: 220,
          corriente_a: 5,
          potencia_activa_w: 1000,
          potencia_reactiva_var: 0,
          factor_potencia: 1,
          angulo_fasorial_grados: 120,
        },
        T: {
          tension_v: 220,
          corriente_a: 5,
          potencia_activa_w: 1000,
          potencia_reactiva_var: 0,
          factor_potencia: 1,
          angulo_fasorial_grados: -120,
        },
      },
    }

    const resultado = DiagnosticoFasorialSchema.parse(payloadSinOpcionales)
    expect(resultado.secuencia_fases).toBe('INVERSA')
    expect(resultado.rotacion_correcta).toBe(false)
    expect(resultado.fases.R.tc_invertido_180).toBe(false)
    expect(resultado.alertas_fasoriales).toEqual([])
  })

  it('degrada secuencia_fases desconocida a INCOMPLETA de forma resiliente', () => {
    const invalido = {
      ...payloadValido,
      secuencia_fases: 'DESCONOCIDA',
    }
    const resultado = DiagnosticoFasorialSchema.parse(invalido)
    expect(resultado.secuencia_fases).toBe('INCOMPLETA')
  })
})

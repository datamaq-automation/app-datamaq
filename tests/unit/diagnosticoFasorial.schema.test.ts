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

  it('degrada secuencia_fases desconocida o ausente a NO_DETERMINADA', () => {
    for (const secuencia_fases of ['DESCONOCIDA', undefined, null]) {
      const resultado = DiagnosticoFasorialSchema.parse({ ...payloadValido, secuencia_fases })
      expect(resultado.secuencia_fases).toBe('NO_DETERMINADA')
    }
  })

  it('acepta NO_DETERMINADA y conserva INCOMPLETA', () => {
    for (const secuencia_fases of ['NO_DETERMINADA', 'INCOMPLETA']) {
      const resultado = DiagnosticoFasorialSchema.parse({ ...payloadValido, secuencia_fases })
      expect(resultado.secuencia_fases).toBe(secuencia_fases)
    }
  })

  it('no convierte rotacion_correcta null u omitida en false', () => {
    for (const rotacion_correcta of [null, undefined]) {
      const resultado = DiagnosticoFasorialSchema.parse({ ...payloadValido, rotacion_correcta })
      expect(resultado.rotacion_correcta).toBeNull()
    }
  })

  it('no asume CORRECTO ni valores de medición cuando faltan datos', () => {
    const resultado = DiagnosticoFasorialSchema.parse({
      ...payloadValido,
      fases: { R: { estado_ti: null, factor_potencia: null }, S: {} },
    })
    for (const fase of [resultado.fases.R, resultado.fases.S, resultado.fases.T]) {
      expect(fase.estado_ti).toBe('SIN_DATOS')
      expect(fase.factor_potencia).toBeNull()
      expect(fase.tension_v).toBeNull()
    }
  })
})

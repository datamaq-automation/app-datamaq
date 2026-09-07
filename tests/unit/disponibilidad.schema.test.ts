import { describe, expect, it } from 'vitest'
import { MetricasOEEResponseSchema, MetricasOEEFiltroSchema } from '@/core/schemas/disponibilidad'

describe('MetricasOEEResponseSchema', () => {
  const payloadValido = {
    maquina_id: 'maq-prensa-01',
    periodo_inicio: '2026-08-31T11:15:00Z',
    periodo_fin: '2026-09-07T11:15:00Z',
    tiempo_total_segundos: 604800.0,
    tiempo_marcha_segundos: 423360.0,
    tiempo_parada_programada_segundos: 86400.0,
    tiempo_parada_no_programada_segundos: 95040.0,
    disponibilidad_oee_porcentaje: 81.67,
    mtbf_horas: 46.8,
    mttr_horas: 10.5,
    cantidad_paradas_no_programadas: 4,
    cantidad_paradas_programadas: 2,
    cantidad_ciclos_marcha: 6,
  }

  it('valida un payload de métricas OEE completo y correcto', () => {
    const res = MetricasOEEResponseSchema.parse(payloadValido)
    expect(res.maquina_id).toBe('maq-prensa-01')
    expect(res.disponibilidad_oee_porcentaje).toBe(81.67)
    expect(res.mtbf_horas).toBe(46.8)
    expect(res.mttr_horas).toBe(10.5)
  })

  it('permite mtbf_horas y mttr_horas nulos cuando no hay paradas registradas', () => {
    const sinFallas = {
      ...payloadValido,
      mtbf_horas: null,
      mttr_horas: null,
      cantidad_paradas_no_programadas: 0,
    }
    const res = MetricasOEEResponseSchema.parse(sinFallas)
    expect(res.mtbf_horas).toBeNull()
    expect(res.mttr_horas).toBeNull()
  })

  it('rechaza disponibilidad fuera del rango 0-100', () => {
    expect(() =>
      MetricasOEEResponseSchema.parse({
        ...payloadValido,
        disponibilidad_oee_porcentaje: 105,
      }),
    ).toThrow()

    expect(() =>
      MetricasOEEResponseSchema.parse({
        ...payloadValido,
        disponibilidad_oee_porcentaje: -5,
      }),
    ).toThrow()
  })

  it('rechaza maquina_id vacía o tiempos negativos', () => {
    expect(() =>
      MetricasOEEResponseSchema.parse({
        ...payloadValido,
        maquina_id: '',
      }),
    ).toThrow()

    expect(() =>
      MetricasOEEResponseSchema.parse({
        ...payloadValido,
        tiempo_marcha_segundos: -10,
      }),
    ).toThrow()
  })
})

describe('MetricasOEEFiltroSchema', () => {
  it('valida filtros opcionales de ventana temporal', () => {
    expect(MetricasOEEFiltroSchema.parse({})).toEqual({})
    expect(
      MetricasOEEFiltroSchema.parse({
        dias: 30,
        desde: '2026-08-01T00:00:00Z',
        hasta: '2026-08-31T23:59:59Z',
      }),
    ).toEqual({
      dias: 30,
      desde: '2026-08-01T00:00:00Z',
      hasta: '2026-08-31T23:59:59Z',
    })
  })

  it('rechaza días fuera de rango 1 a 90', () => {
    expect(() => MetricasOEEFiltroSchema.parse({ dias: 0 })).toThrow()
    expect(() => MetricasOEEFiltroSchema.parse({ dias: 100 })).toThrow()
  })
})

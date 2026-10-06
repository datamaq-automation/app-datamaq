import { describe, expect, it } from 'vitest'
import { MaquinaInferidaSchema, ListaMaquinasInferidaSchema } from '@/shared/schemas/maquina'

describe('Maquina Schemas', () => {
  it('valida MaquinaInferidaSchema con datos válidos', () => {
    const data = {
      id: '550e8400-e29b-41d4-a716-446655440001',
      nombre: 'Motor Trifásico',
      tipo_maquina: 'Motor',
      confianza: 0.92,
      patrones_detectados: ['pico-arranque', 'carga-variable'],
      energia_kwh_mes: 1250.5,
      costo_estimado_ars: 5625.75,
    }
    const result = MaquinaInferidaSchema.parse(data)
    expect(result).toEqual(data)
  })

  it('rechaza confianza fuera de [0, 1]', () => {
    const data = {
      id: '550e8400-e29b-41d4-a716-446655440002',
      nombre: 'Motor',
      tipo_maquina: 'Motor',
      confianza: 1.5,
      patrones_detectados: [],
      energia_kwh_mes: 100,
      costo_estimado_ars: 450,
    }
    expect(() => MaquinaInferidaSchema.parse(data)).toThrow()
  })

  it('valida ListaMaquinasInferidaSchema con múltiples máquinas', () => {
    const data = {
      dispositivo_id: '550e8400-e29b-41d4-a716-446655440010',
      maquinas_inferidas: [
        {
          id: '550e8400-e29b-41d4-a716-446655440003',
          nombre: 'Motor 1',
          tipo_maquina: 'Motor',
          confianza: 0.92,
          patrones_detectados: ['pico-arranque'],
          energia_kwh_mes: 1250,
          costo_estimado_ars: 5625,
        },
      ],
      ultima_ejecucion_ml: '2026-10-06T03:30:00Z',
      total_confianza_prom: 0.92,
    }
    const result = ListaMaquinasInferidaSchema.parse(data)
    expect(result.maquinas_inferidas).toHaveLength(1)
  })

  it('valida lista vacía de máquinas', () => {
    const data = {
      dispositivo_id: '550e8400-e29b-41d4-a716-446655440011',
      maquinas_inferidas: [],
      ultima_ejecucion_ml: '2026-10-06T03:30:00Z',
      total_confianza_prom: 0,
    }
    const result = ListaMaquinasInferidaSchema.parse(data)
    expect(result.maquinas_inferidas).toHaveLength(0)
  })
})

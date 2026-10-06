import { describe, expect, it } from 'vitest'
import { NodoCriteriosSchema } from '@/shared/schemas/nodo'

describe('NodoCriterios Schema', () => {
  it('valida nodo con criterios completos', () => {
    const data = {
      id: 'node-test',
      nombre: 'Nodo Test',
      tipo: 'tgbt' as const,
      parent_id: null,
      nivel_tension: 'BT' as const,
      device_id: 'dev-1',
      es_virtual: false,
      orden: 0,
      voltaje: '380V',
      corriente_nominal: 1000,
      tipo_fase: 'trifásica' as const,
      estado: 'en_servicio' as const,
      sector: 'Producción',
    }

    const result = NodoCriteriosSchema.parse(data)
    expect(result.voltaje).toBe('380V')
    expect(result.sector).toBe('Producción')
  })

  it('acepta nodo sin voltaje especificado', () => {
    const data = {
      id: 'node-test',
      nombre: 'Nodo Test',
      tipo: 'tgbt' as const,
      parent_id: null,
      es_virtual: false,
      orden: 0,
    }

    const result = NodoCriteriosSchema.parse(data)
    expect(result.voltaje).toBeUndefined()
  })

  it('rechaza tipo_fase inválido', () => {
    const data = {
      id: 'node-test',
      nombre: 'Nodo Test',
      tipo: 'tgbt' as const,
      parent_id: null,
      es_virtual: false,
      orden: 0,
      tipo_fase: 'bifásica',
    }

    expect(() => NodoCriteriosSchema.parse(data)).toThrow()
  })

  it('rechaza estado inválido', () => {
    const data = {
      id: 'node-test',
      nombre: 'Nodo Test',
      tipo: 'tgbt' as const,
      parent_id: null,
      es_virtual: false,
      orden: 0,
      estado: 'funcionando',
    }

    expect(() => NodoCriteriosSchema.parse(data)).toThrow()
  })
})

import { describe, expect, it } from 'vitest'

import { evaluarEstadoDemanda } from '@/features/telemetria/dominio/demandaPotencia'

describe('dominio — evaluarEstadoDemanda', () => {
  it('detecta exceso de demanda cuando adquirida supera la contratada', () => {
    const resultado = evaluarEstadoDemanda(100, 115)
    expect(resultado.estado).toBe('exceso')
    expect(resultado.excesoKw).toBe(15)
    expect(resultado.porcentajeUso).toBe(115)
  })

  it('clasifica como advertencia cuando se alcanza o supera el 90% de la contratada sin excederla', () => {
    const resultado90 = evaluarEstadoDemanda(100, 90)
    expect(resultado90.estado).toBe('advertencia')
    expect(resultado90.excesoKw).toBe(0)
    expect(resultado90.porcentajeUso).toBe(90)

    const resultado99 = evaluarEstadoDemanda(200, 198)
    expect(resultado99.estado).toBe('advertencia')
    expect(resultado99.excesoKw).toBe(0)
    expect(resultado99.porcentajeUso).toBe(99)
  })

  it('clasifica como normal cuando la demanda está por debajo del 90% de la contratada', () => {
    const resultado = evaluarEstadoDemanda(100, 75)
    expect(resultado.estado).toBe('normal')
    expect(resultado.excesoKw).toBe(0)
    expect(resultado.porcentajeUso).toBe(75)
  })

  it('retorna indeterminado si contratada es null o menor o igual a 0', () => {
    const resNull = evaluarEstadoDemanda(null, 50)
    expect(resNull.estado).toBe('indeterminado')
    expect(resNull.excesoKw).toBe(0)
    expect(resNull.porcentajeUso).toBeNull()

    const resCero = evaluarEstadoDemanda(0, 50)
    expect(resCero.estado).toBe('indeterminado')
    expect(resCero.porcentajeUso).toBeNull()
  })

  it('retorna indeterminado si adquirida es null', () => {
    const resultado = evaluarEstadoDemanda(100, null)
    expect(resultado.estado).toBe('indeterminado')
    expect(resultado.excesoKw).toBe(0)
    expect(resultado.porcentajeUso).toBeNull()
  })
})

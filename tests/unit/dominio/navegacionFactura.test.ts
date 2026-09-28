import { describe, expect, it } from 'vitest'

import { vecinosPeriodo } from '@/features/facturas/dominio/navegacionFactura'

describe('features/facturas/dominio/vecinosPeriodo', () => {
  it('devuelve los períodos con factura inmediatos, salteando los s/f (T2)', () => {
    expect(vecinosPeriodo(['2024-04', '2024-01', '2024-03'], '2024-03')).toEqual({
      anterior: '2024-01',
      siguiente: '2024-04',
    })
  })

  it('en los extremos o con un período ausente devuelve null (T3)', () => {
    const periodos = ['2024-01', '2024-03']
    expect(vecinosPeriodo(periodos, '2024-01')).toEqual({ anterior: null, siguiente: '2024-03' })
    expect(vecinosPeriodo(periodos, '2024-03')).toEqual({ anterior: '2024-01', siguiente: null })
    expect(vecinosPeriodo(periodos, '2024-02')).toEqual({ anterior: null, siguiente: null })
  })
})

import { describe, expect, it } from 'vitest'

import { leerVentanaDeQuery, ventanaAQuery } from '@/features/telemetria/dominio/ventanaUrl'

const AHORA = Date.parse('2026-09-24T12:00:00Z')

describe('features/telemetria/dominio/ventanaUrl', () => {
  it('lee periodo y conta válidos (T1)', () => {
    expect(leerVentanaDeQuery({ periodo: '8h', conta: '2026-09-20T14:00:00Z' }, AHORA)).toEqual({
      horas: 8,
      hasta: new Date('2026-09-20T14:00:00Z'),
      invalida: false,
    })
    expect(leerVentanaDeQuery({ periodo: '7d' }, AHORA).horas).toBe(168)
  })

  it('sin parámetros es 24 h en vivo (T2)', () => {
    expect(leerVentanaDeQuery({}, AHORA)).toEqual({ horas: 24, hasta: null, invalida: false })
  })

  it('descarta valores desconocidos, fechas inválidas o futuras y arrays (T3)', () => {
    for (const query of [
      { periodo: '3h' },
      { conta: 'abc' },
      { conta: '2026-09-25T00:00:00Z' },
      { periodo: ['8h', '24h'] },
      { conta: ['2026-09-20T14:00:00Z'] },
    ]) {
      expect(leerVentanaDeQuery(query, AHORA)).toEqual({ horas: 24, hasta: null, invalida: true })
    }
    // Un parámetro válido se conserva aunque el otro se descarte.
    expect(leerVentanaDeQuery({ periodo: '8h', conta: 'abc' }, AHORA)).toEqual({
      horas: 8,
      hasta: null,
      invalida: true,
    })
  })

  it('escribe solo lo que difiere del valor por defecto (T4)', () => {
    expect(ventanaAQuery(24, null)).toEqual({})
    expect(ventanaAQuery(168, new Date('2026-09-20T14:00:00.123Z'))).toEqual({
      periodo: '7d',
      conta: '2026-09-20T14:00:00Z',
    })
    expect(ventanaAQuery(0.25, null)).toEqual({})
  })
})

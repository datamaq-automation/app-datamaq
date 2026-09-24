import { describe, expect, it } from 'vitest'

import { tituloEnergia } from '@/features/telemetria/dominio/tituloEnergia'

function dias(n: number, conPrimerNulo = false) {
  const lista = Array.from({ length: n }, (_, i) => ({
    periodo: `2026-09-${String(i + 1).padStart(2, '0')}`,
    energia_activa_neta_kwh: 10,
  }))
  return conPrimerNulo
    ? [{ periodo: '2026-08-31', energia_activa_neta_kwh: null }, ...lista]
    : lista
}

describe('features/telemetria/dominio/tituloEnergia', () => {
  it('con el período completo mantiene el título de siempre (T1)', () => {
    expect(tituloEnergia('30d', dias(30))).toBe('Energía activa (últimos 30 días)')
    expect(tituloEnergia('12m', dias(12))).toBe('Energía activa (últimos 12 meses)')
  })

  it('con menos datos que lo pedido dice cuántos hay, sin contar el período nulo (T2)', () => {
    expect(tituloEnergia('30d', dias(7, true))).toBe('Energía activa (7 de 30 días disponibles)')
  })

  it('usa singular con un solo período y cuenta meses en 12m (T3)', () => {
    expect(tituloEnergia('30d', dias(1))).toBe('Energía activa (1 de 30 días disponible)')
    expect(tituloEnergia('12m', dias(3))).toBe('Energía activa (3 de 12 meses disponibles)')
  })

  it('sin datos mantiene el título de siempre (T4)', () => {
    expect(tituloEnergia('30d', [])).toBe('Energía activa (últimos 30 días)')
    expect(tituloEnergia('12m', [])).toBe('Energía activa (últimos 12 meses)')
  })
})

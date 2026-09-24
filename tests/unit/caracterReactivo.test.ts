import { describe, expect, it } from 'vitest'

import { caracterReactivo } from '@/shared/electrotecnia/potencia'

describe('shared/electrotecnia/potencia: caracterReactivo', () => {
  it('usa el ángulo φ cuando está disponible (T1)', () => {
    expect(caracterReactivo(-30, -900)).toBe('inductivo')
    expect(caracterReactivo(20, 900)).toBe('capacitivo')
    expect(caracterReactivo(0.05, 900)).toBeNull()
  })

  it('sin φ usa el signo de Q, con banda muerta de 10 var (T2)', () => {
    expect(caracterReactivo(null, 90)).toBe('inductivo')
    expect(caracterReactivo(undefined, -500)).toBe('capacitivo')
    expect(caracterReactivo(null, 5)).toBeNull()
    expect(caracterReactivo(null, null)).toBeNull()
  })
})

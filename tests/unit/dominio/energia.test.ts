import { describe, expect, it } from 'vitest'

import { energiaNeta } from '@/features/telemetria/dominio/energia'

describe('features/telemetria/dominio/energia', () => {
  it('calcula la energía neta cuando ambos valores están presentes', () => {
    expect(energiaNeta(100, 20)).toBe(80)
    expect(energiaNeta(50, 0)).toBe(50)
  })

  it('devuelve importada si exportada es nula o indefinida', () => {
    expect(energiaNeta(100, null)).toBe(100)
    expect(energiaNeta(100, undefined)).toBe(100)
  })

  it('devuelve null si la energía importada es nula', () => {
    expect(energiaNeta(null, 20)).toBeNull()
    expect(energiaNeta(undefined, 20)).toBeNull()
  })
})

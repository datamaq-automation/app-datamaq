import { describe, expect, it } from 'vitest'

import { formatearEnergiaReactiva } from '@/features/facturas/dominio/formatoFactura'

describe('features/facturas/dominio/formatearEnergiaReactiva', () => {
  it('null es "—", no 0 (T5)', () => {
    expect(formatearEnergiaReactiva(null)).toBe('—')
  })

  it('menos de 1000 en kVArh, desde 1000 en MVArh (T5)', () => {
    expect(formatearEnergiaReactiva(950)).toBe('950.00 kVArh')
    expect(formatearEnergiaReactiva(83304)).toBe('83.30 MVArh')
  })
})

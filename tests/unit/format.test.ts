import {
  formatearAmperaje,
  formatearEnergia,
  formatearFactorPotencia,
  formatearFecha,
  formatearPotencia,
  formatearTension,
} from '@/shared/utils/format'

describe('shared/utils/format', () => {
  it('formatearPotencia maneja null y magnitudes', () => {
    expect(formatearPotencia(null)).toBe('—')
    expect(formatearPotencia(999)).toBe('999.0 W')
    expect(formatearPotencia(1_500)).toBe('1.50 kW')
    expect(formatearPotencia(2_500_000)).toBe('2.50 MW')
  })

  it('formatearEnergia maneja null y magnitudes', () => {
    expect(formatearEnergia(null)).toBe('—')
    expect(formatearEnergia(50)).toBe('50.00 kWh')
    expect(formatearEnergia(2_000)).toBe('2.00 MWh')
  })

  it('formatearFactorPotencia maneja null y valor', () => {
    expect(formatearFactorPotencia(null)).toBe('—')
    expect(formatearFactorPotencia(0.9876)).toBe('0.99')
  })

  it('formatearTension maneja null y valor', () => {
    expect(formatearTension(null)).toBe('—')
    expect(formatearTension(223.44)).toBe('223.4 V')
  })

  it('formatearAmperaje maneja null y valor', () => {
    expect(formatearAmperaje(null)).toBe('—')
    expect(formatearAmperaje(1.2)).toBe('1.20 A')
  })

  it('formatearFecha maneja null, fechas inválidas y válidas', () => {
    expect(formatearFecha(null)).toBe('—')
    expect(formatearFecha('no-es-fecha')).toBe('—')
    expect(formatearFecha('2026-08-17T12:00:00Z')).not.toBe('—')
  })
})

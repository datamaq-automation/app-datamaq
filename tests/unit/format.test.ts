import {
  calcularCompensacionReactiva,
  formatearAmperaje,
  formatearEnergia,
  formatearFactorPotencia,
  formatearFecha,
  formatearMonedaARS,
  formatearPotencia,
  formatearPotenciaReactiva,
  formatearTension,
} from '@/shared/utils/format'

describe('shared/utils/format', () => {
  it('formatearPotencia maneja null y magnitudes', () => {
    expect(formatearPotencia(null)).toBe('—')
    expect(formatearPotencia(999)).toBe('999.0 W')
    expect(formatearPotencia(1_500)).toBe('1.50 kW')
    expect(formatearPotencia(2_500_000)).toBe('2.50 MW')
  })

  it('formatearPotenciaReactiva maneja null y magnitudes positivas/negativas', () => {
    expect(formatearPotenciaReactiva(null)).toBe('—')
    expect(formatearPotenciaReactiva(450.5)).toBe('450.5 VAR')
    expect(formatearPotenciaReactiva(25_400)).toBe('25.40 kVAR')
    expect(formatearPotenciaReactiva(-18_700)).toBe('-18.70 kVAR')
    expect(formatearPotenciaReactiva(1_800_000)).toBe('1.80 MVAR')
  })

  it('calcularCompensacionReactiva calcula Qc necesario para FP 0.95', () => {
    // Casos nulos o sin consumo
    expect(calcularCompensacionReactiva(null, 0.8)).toBe(0)
    expect(calcularCompensacionReactiva(10000, null)).toBe(0)
    expect(calcularCompensacionReactiva(0, 0.8)).toBe(0)

    // Si el FP ya es >= 0.95, no se requiere compensación
    expect(calcularCompensacionReactiva(100_000, 0.95)).toBe(0)
    expect(calcularCompensacionReactiva(100_000, 0.98)).toBe(0)

    // Con P = 100 kW y FP = 0.80 -> Qc ≈ 42.13 kVAR (42132 VAR)
    const qc = calcularCompensacionReactiva(100_000, 0.8)
    expect(qc).toBeGreaterThan(40_000)
    expect(qc).toBeLessThan(45_000)
    expect(qc).toBe(42132)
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

  it('formatearMonedaARS maneja null y montos con formato argentino', () => {
    expect(formatearMonedaARS(null)).toBe('—')
    expect(formatearMonedaARS(1098487.8)).toContain('$')
    expect(formatearMonedaARS(1098487.8)).toContain('1.098.487,80')
  })
})

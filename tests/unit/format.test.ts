import {
  esObsoleto,
  formatearAmperaje,
  formatearEdadRelativa,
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

describe('formatearEdadRelativa / esObsoleto', () => {
  const en = (iso: string) => new Date(iso)

  it('formatearEdadRelativa devuelve guion para null e inválidos', () => {
    expect(formatearEdadRelativa(null, en('2026-08-17T12:00:00Z'))).toBe('—')
    expect(formatearEdadRelativa('no-es-fecha', en('2026-08-17T12:00:00Z'))).toBe('—')
  })

  it('formatearEdadRelativa escala segundos, minutos, horas y días', () => {
    expect(formatearEdadRelativa('2026-08-17T12:00:00Z', en('2026-08-17T12:00:05Z'))).toBe(
      'hace 5s',
    )
    expect(formatearEdadRelativa('2026-08-17T12:00:00Z', en('2026-08-17T12:01:30Z'))).toBe(
      'hace 1m',
    )
    expect(formatearEdadRelativa('2026-08-17T12:00:00Z', en('2026-08-17T13:30:00Z'))).toBe(
      'hace 1h',
    )
    expect(formatearEdadRelativa('2026-08-17T12:00:00Z', en('2026-08-19T12:00:00Z'))).toBe(
      'hace 2d',
    )
  })

  it('formatearEdadRelativa clampa a cero la diferencia negativa', () => {
    expect(formatearEdadRelativa('2026-08-17T12:00:05Z', en('2026-08-17T12:00:00Z'))).toBe(
      'hace 0s',
    )
  })

  it('esObsoleto es false para null, inválido y diferencia negativa', () => {
    expect(esObsoleto(null, en('2026-08-17T12:00:00Z'), 30_000)).toBe(false)
    expect(esObsoleto('no-es-fecha', en('2026-08-17T12:00:00Z'), 30_000)).toBe(false)
    expect(esObsoleto('2026-08-17T12:00:05Z', en('2026-08-17T12:00:00Z'), 30_000)).toBe(false)
  })

  it('esObsoleto es true pasado el umbral y false en el límite exacto', () => {
    expect(esObsoleto('2026-08-17T12:00:00Z', en('2026-08-17T12:00:30Z'), 30_000)).toBe(false)
    expect(esObsoleto('2026-08-17T12:00:00Z', en('2026-08-17T12:00:31Z'), 30_000)).toBe(true)
  })
})

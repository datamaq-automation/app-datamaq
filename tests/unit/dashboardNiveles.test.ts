import { describe, expect, it } from 'vitest'

import {
  NIVELES_HMI_INFO,
  esVisibleEnNivelHmi,
  formatearTituloPotencia,
} from '@/features/telemetria/dominio/dashboardNiveles'

describe('features/telemetria/dominio/dashboardNiveles', () => {
  it('esVisibleEnNivelHmi muestra todo en modo todos y filtra por nivel específico', () => {
    expect(esVisibleEnNivelHmi('todos', [1])).toBe(true)
    expect(esVisibleEnNivelHmi(2, [1, 2])).toBe(true)
    expect(esVisibleEnNivelHmi(3, [1, 2])).toBe(false)
  })

  it('formatearTituloPotencia cubre rangos en vivo e histórico', () => {
    expect(formatearTituloPotencia(null, 1)).toBe('Potencia activa (última hora)')
    expect(formatearTituloPotencia(null, 8)).toBe('Potencia activa (últimas 8 horas)')
    expect(formatearTituloPotencia(null, 24)).toBe('Potencia activa (últimas 24 horas)')
    expect(formatearTituloPotencia(null, 168)).toBe('Potencia activa (últimos 7 días)')
    expect(formatearTituloPotencia(new Date('2026-11-01T12:00:00Z'), 24)).toContain(
      'Potencia activa (',
    )
  })

  it('NIVELES_HMI_INFO define los 5 modos operativos ISA-101', () => {
    expect(Object.keys(NIVELES_HMI_INFO)).toEqual(['1', '2', '3', '4', 'todos'])
  })
})

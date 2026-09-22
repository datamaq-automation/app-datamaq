import { describe, it, expect } from 'vitest'
import { calcularRangoVoltaje, useVoltageScaling } from '@/shared/composables/useVoltageScaling'

describe('useVoltageScaling', () => {
  describe('calcularRangoVoltaje', () => {
    it('BT 220V: calcula rango ±10%', () => {
      const rango = calcularRangoVoltaje('BT', 220)

      expect(rango.nominal).toBe(220)
      expect(rango.minimo).toBe(198)
      expect(rango.maximo).toBe(242)
      expect(rango.tolerancia_pct).toBe(10)
    })

    it('BT 380V trifásica: calcula rango ±10%', () => {
      const rango = calcularRangoVoltaje('BT', 380)

      expect(rango.nominal).toBe(380)
      expect(rango.minimo).toBe(342)
      expect(rango.maximo).toBe(418)
    })

    it('MT 7967V (13.8kV/√3): calcula rango ±10%', () => {
      const rango = calcularRangoVoltaje('MT', 7967)

      expect(rango.nominal).toBe(7967)
      expect(rango.minimo).toBeCloseTo(7170.3, 1)
      expect(rango.maximo).toBeCloseTo(8763.7, 1)
    })

    it('MT 19900V (34.5kV/√3): calcula rango ±10%', () => {
      const rango = calcularRangoVoltaje('MT', 19900)

      expect(rango.nominal).toBe(19900)
      expect(rango.minimo).toBeCloseTo(17910, 0)
      expect(rango.maximo).toBeCloseTo(21890, 0)
    })

    it('null nivel_tension: devuelve rango BT por defecto si hay nominal', () => {
      const rango = calcularRangoVoltaje(null, 220)

      expect(rango.nominal).toBe(220)
      expect(rango.minimo).toBe(198)
    })

    it('null tension_nominal_fase_V: fallback a 220V', () => {
      const rango = calcularRangoVoltaje('BT', null)

      expect(rango.nominal).toBe(220)
      expect(rango.minimo).toBe(198)
      expect(rango.maximo).toBe(242)
    })

    it('ambos null: fallback a 220V BT legacy', () => {
      const rango = calcularRangoVoltaje(null, null)

      expect(rango.nominal).toBe(220)
      expect(rango.minimo).toBe(198)
      expect(rango.maximo).toBe(242)
    })

    it('undefined nivel_tension: fallback a 220V', () => {
      const rango = calcularRangoVoltaje(undefined, undefined)

      expect(rango.nominal).toBe(220)
      expect(rango.minimo).toBe(198)
    })

    it('0V nominal: calcula rango ±0', () => {
      const rango = calcularRangoVoltaje('BT', 0)

      expect(rango.nominal).toBe(0)
      expect(rango.minimo).toBe(0)
      expect(rango.maximo).toBe(0)
    })
  })

  describe('useVoltageScaling', () => {
    it('retorna computed refs con rango dinámico BT', () => {
      const { rango, minimo, maximo, nominal } = useVoltageScaling('BT', 220)

      expect(nominal.value).toBe(220)
      expect(minimo.value).toBe(198)
      expect(maximo.value).toBe(242)
      expect(rango.value.tolerancia_pct).toBe(10)
    })

    it('retorna computed refs con rango dinámico MT', () => {
      const { minimo, maximo, nominal } = useVoltageScaling('MT', 7967)

      expect(nominal.value).toBe(7967)
      expect(minimo.value).toBeCloseTo(7170.3, 1)
      expect(maximo.value).toBeCloseTo(8763.7, 1)
    })

    it('fallback a 220V si no hay nominal', () => {
      const { nominal } = useVoltageScaling('BT', null)

      expect(nominal.value).toBe(220)
    })
  })
})

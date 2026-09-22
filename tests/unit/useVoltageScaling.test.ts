import { describe, it, expect } from 'vitest'
import { ref } from 'vue'

import { calcularRangoVoltaje, useVoltageScaling } from '@/shared/composables/useVoltageScaling'

describe('useVoltageScaling', () => {
  describe('calcularRangoVoltaje', () => {
    it('BT 220V: calcula rango ±10%', () => {
      const rango = calcularRangoVoltaje(220)

      expect(rango.nominal).toBe(220)
      expect(rango.minimo).toBe(198)
      expect(rango.maximo).toBe(242)
      expect(rango.tolerancia_pct).toBe(10)
    })

    it('BT 380V trifásica: calcula rango ±10%', () => {
      const rango = calcularRangoVoltaje(380)

      expect(rango.nominal).toBe(380)
      expect(rango.minimo).toBe(342)
      expect(rango.maximo).toBe(418)
    })

    it('MT 13200V compuesta: calcula rango ±10%', () => {
      const rango = calcularRangoVoltaje(13200)

      expect(rango.nominal).toBe(13200)
      expect(rango.minimo).toBe(11880)
      expect(rango.maximo).toBe(14520)
    })

    it('null nominal: fallback a 220V', () => {
      const rango = calcularRangoVoltaje(null)

      expect(rango.nominal).toBe(220)
      expect(rango.minimo).toBe(198)
      expect(rango.maximo).toBe(242)
    })

    it('undefined nominal: fallback a 220V', () => {
      const rango = calcularRangoVoltaje(undefined)

      expect(rango.nominal).toBe(220)
      expect(rango.minimo).toBe(198)
    })

    it('0V nominal: calcula rango ±0', () => {
      const rango = calcularRangoVoltaje(0)

      expect(rango.nominal).toBe(0)
      expect(rango.minimo).toBe(0)
      expect(rango.maximo).toBe(0)
    })
  })

  describe('useVoltageScaling', () => {
    it('retorna computed refs con valor plano', () => {
      const { rango, minimo, maximo, nominal } = useVoltageScaling(220)

      expect(nominal.value).toBe(220)
      expect(minimo.value).toBe(198)
      expect(maximo.value).toBe(242)
      expect(rango.value.tolerancia_pct).toBe(10)
    })

    it('retorna computed refs reactivos ante un ref', () => {
      const fuente = ref<number | null>(220)
      const { nominal, minimo, maximo } = useVoltageScaling(fuente)

      expect(nominal.value).toBe(220)
      expect(minimo.value).toBe(198)

      fuente.value = 13200
      expect(nominal.value).toBe(13200)
      expect(minimo.value).toBe(11880)
      expect(maximo.value).toBe(14520)
    })

    it('retorna computed refs con un getter', () => {
      const { nominal } = useVoltageScaling(() => 380)

      expect(nominal.value).toBe(380)
    })

    it('fallback a 220V si no hay nominal', () => {
      const { nominal } = useVoltageScaling(null)

      expect(nominal.value).toBe(220)
    })
  })
})

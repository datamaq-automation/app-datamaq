import { describe, expect, it } from 'vitest'

import {
  clasificarDesbalanceCorriente,
  clasificarDesbalanceTension,
  clasificarFactorPotencia,
  clasificarThdTension,
  clasificarTension,
  esCargaStandby,
  MOTIVO_THD_I_NO_FIABLE,
  presentarThdI,
} from '@/features/telemetria/dominio/calidadEnergia'

describe('features/telemetria/dominio/calidadEnergia', () => {
  describe('clasificarFactorPotencia', () => {
    it('respeta veredicto de analítica de backend cuando está presente', () => {
      expect(clasificarFactorPotencia(0.8, 'OPTIMO')).toBe('optimo')
      expect(clasificarFactorPotencia(0.99, 'ADVERTENCIA')).toBe('advertencia')
      expect(clasificarFactorPotencia(0.98, 'PENALIZADO')).toBe('critico')
      expect(clasificarFactorPotencia(0.98, 'SIN_DATOS')).toBe('vacio')
    })

    it('clasifica según umbrales locales cuando no hay estado de backend', () => {
      expect(clasificarFactorPotencia(null)).toBe('vacio')
      expect(clasificarFactorPotencia(undefined)).toBe('vacio')
      expect(clasificarFactorPotencia(NaN)).toBe('vacio')
      expect(clasificarFactorPotencia(0.95)).toBe('optimo')
      expect(clasificarFactorPotencia(0.96)).toBe('optimo')
      expect(clasificarFactorPotencia(0.94)).toBe('advertencia')
      expect(clasificarFactorPotencia(0.85)).toBe('advertencia')
      expect(clasificarFactorPotencia(0.84)).toBe('critico')
      expect(clasificarFactorPotencia(0.5)).toBe('critico')
    })
  })

  describe('clasificarTension', () => {
    it('devuelve vacio ante datos nulos o no válidos', () => {
      expect(clasificarTension(null)).toBe('vacio')
      expect(clasificarTension(undefined)).toBe('vacio')
      expect(clasificarTension(NaN)).toBe('vacio')
    })

    it('clasifica como optimo dentro de la banda ENRE (198 V a 242 V)', () => {
      expect(clasificarTension(198)).toBe('optimo')
      expect(clasificarTension(220)).toBe('optimo')
      expect(clasificarTension(242)).toBe('optimo')
    })

    it('clasifica como advertencia en tramos de tolerancia moderada', () => {
      expect(clasificarTension(190)).toBe('advertencia')
      expect(clasificarTension(197.9)).toBe('advertencia')
      expect(clasificarTension(242.1)).toBe('advertencia')
      expect(clasificarTension(248)).toBe('advertencia')
    })

    it('clasifica como peligro en subtensión o sobretensión extrema', () => {
      expect(clasificarTension(189.9)).toBe('peligro')
      expect(clasificarTension(150)).toBe('peligro')
      expect(clasificarTension(248.1)).toBe('peligro')
      expect(clasificarTension(270)).toBe('peligro')
    })
  })

  describe('clasificarDesbalanceTension', () => {
    it('clasifica VUR según límites normativos', () => {
      expect(clasificarDesbalanceTension(null)).toBe('normal')
      expect(clasificarDesbalanceTension(undefined)).toBe('normal')
      expect(clasificarDesbalanceTension(1.5)).toBe('normal')
      expect(clasificarDesbalanceTension(2.0)).toBe('normal')
      expect(clasificarDesbalanceTension(2.1)).toBe('advertencia')
      expect(clasificarDesbalanceTension(3.0)).toBe('advertencia')
      expect(clasificarDesbalanceTension(3.1)).toBe('critico')
    })
  })

  describe('clasificarDesbalanceCorriente', () => {
    it('clasifica desbalance de corriente en alimentadores con umbral 10%', () => {
      expect(clasificarDesbalanceCorriente(null)).toBe('normal')
      expect(clasificarDesbalanceCorriente(8)).toBe('normal')
      expect(clasificarDesbalanceCorriente(10)).toBe('normal')
      expect(clasificarDesbalanceCorriente(10.1)).toBe('advertencia')
    })
  })

  describe('esCargaStandby', () => {
    it('reconoce equipos con tensión activa pero corriente despreciable (< 3 A)', () => {
      expect(esCargaStandby(220, 1.2)).toBe(true)
      expect(esCargaStandby(220, 3.0)).toBe(false)
      expect(esCargaStandby(220, 15)).toBe(false)
      expect(esCargaStandby(170, 1.0)).toBe(false) // Tensión muy baja, no es standby normal
      expect(esCargaStandby(null, 1.0)).toBe(false)
      expect(esCargaStandby(220, null)).toBe(false)
    })
  })

  describe('clasificarThdTension', () => {
    it('devuelve vacio ante datos nulos o no válidos', () => {
      expect(clasificarThdTension(null)).toBe('vacio')
      expect(clasificarThdTension(undefined)).toBe('vacio')
      expect(clasificarThdTension(NaN)).toBe('vacio')
    })

    it('clasifica como optimo hasta el límite de 5 %', () => {
      expect(clasificarThdTension(0)).toBe('optimo')
      expect(clasificarThdTension(4.9)).toBe('optimo')
      expect(clasificarThdTension(5.0)).toBe('optimo')
    })

    it('clasifica como critico por encima de 5 %', () => {
      expect(clasificarThdTension(5.01)).toBe('critico')
      expect(clasificarThdTension(992.5)).toBe('critico')
    })
  })

  describe('presentarThdI', () => {
    it('muestra el valor solo cuando el backend marca la lectura como fiable', () => {
      expect(presentarThdI(12, true)).toEqual({ tipo: 'valor', valorPct: 12 })
    })

    it('oculta el valor como dato fiable cuando fiable es false, null o ausente', () => {
      const esperado = {
        tipo: 'sin_dato_fiable',
        motivo: 'corriente baja: THD no representativo',
        valorCrudoPct: 992.5,
      }
      expect(presentarThdI(992.5, false)).toEqual(esperado)
      expect(presentarThdI(992.5, null)).toEqual(esperado)
      expect(presentarThdI(992.5, undefined)).toEqual(esperado)
    })

    it('expone MOTIVO_THD_I_NO_FIABLE con el texto acordado', () => {
      expect(MOTIVO_THD_I_NO_FIABLE).toBe('corriente baja: THD no representativo')
    })

    it('distingue ausencia de medición de baja fiabilidad: sin valor no es "corriente baja"', () => {
      expect(presentarThdI(null, true)).toEqual({
        tipo: 'sin_medicion',
        motivo: 'Sin medición',
      })
      expect(presentarThdI(undefined, undefined)).toEqual({
        tipo: 'sin_medicion',
        motivo: 'Sin medición',
      })
      expect(presentarThdI(NaN, false)).toEqual({
        tipo: 'sin_medicion',
        motivo: 'Sin medición',
      })
    })

    it('mantiene "corriente baja" solo cuando hay medición y no es fiable', () => {
      expect(presentarThdI(4.2, false)).toEqual({
        tipo: 'sin_dato_fiable',
        motivo: MOTIVO_THD_I_NO_FIABLE,
        valorCrudoPct: 4.2,
      })
    })
  })
})

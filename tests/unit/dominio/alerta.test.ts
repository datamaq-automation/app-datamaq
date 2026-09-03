import { describe, expect, it } from 'vitest'

import {
  esAdvertencia,
  esCritica,
  formatearDuracion,
  formatearHoraAlerta,
  formatearTipoAlerta,
  obtenerFase,
} from '@/features/telemetria/dominio/alerta'
import { alertaValida } from '../../fixtures'

describe('features/telemetria/dominio/alerta', () => {
  describe('esCritica', () => {
    it('reconoce severidades críticas en inglés y español, sin importar mayúsculas', () => {
      expect(esCritica('critical')).toBe(true)
      expect(esCritica('CRITICA')).toBe(true)
      expect(esCritica('Alta')).toBe(true)
      expect(esCritica('media')).toBe(false)
    })
  })

  describe('esAdvertencia', () => {
    it('reconoce severidades de advertencia en inglés y español, sin importar mayúsculas', () => {
      expect(esAdvertencia('warning')).toBe(true)
      expect(esAdvertencia('ADVERTENCIA')).toBe(true)
      expect(esAdvertencia('Media')).toBe(true)
      expect(esAdvertencia('alta')).toBe(false)
    })
  })

  describe('obtenerFase', () => {
    it('usa el campo fase explícito si está presente', () => {
      expect(obtenerFase({ ...alertaValida, fase: 'T' })).toBe('T')
    })

    it('infiere la fase desde el tipo_alerta o el mensaje cuando no hay campo fase', () => {
      expect(obtenerFase({ ...alertaValida, tipo_alerta: 'sobretension_r' })).toBe('R')
      expect(obtenerFase({ ...alertaValida, mensaje: 'Sobretensión en fase s' })).toBe('S')
      expect(obtenerFase({ ...alertaValida, tipo_alerta: 'corriente_t' })).toBe('T')
      expect(obtenerFase({ ...alertaValida, mensaje: 'Falla en el neutro' })).toBe('N')
    })

    it('infiere 3F para tipos trifásicos consolidados', () => {
      expect(obtenerFase({ ...alertaValida, tipo_alerta: 'factor_potencia' })).toBe('3F')
      expect(obtenerFase({ ...alertaValida, tipo_alerta: 'desbalance_vur' })).toBe('3F')
    })

    it('devuelve null cuando no puede inferir ninguna fase', () => {
      expect(
        obtenerFase({ ...alertaValida, tipo_alerta: 'temperatura', mensaje: 'Alerta genérica' }),
      ).toBe(null)
    })
  })

  describe('formatearTipoAlerta', () => {
    it('reemplaza guiones bajos por espacios y pasa a mayúsculas', () => {
      expect(formatearTipoAlerta('factor_potencia_bajo')).toBe('FACTOR POTENCIA BAJO')
    })
  })

  describe('formatearHoraAlerta', () => {
    it('formatea un ISO válido como hora local', () => {
      expect(formatearHoraAlerta('2026-08-17T12:30:00Z')).toMatch(/\d{2}:\d{2}/)
    })

    it('devuelve el string original si la fecha es inválida', () => {
      expect(formatearHoraAlerta('no-es-fecha')).toBe('no-es-fecha')
    })
  })

  describe('formatearDuracion', () => {
    it('devuelve null para valores nulos, indefinidos o no positivos', () => {
      expect(formatearDuracion(null)).toBeNull()
      expect(formatearDuracion(undefined)).toBeNull()
      expect(formatearDuracion(0)).toBeNull()
    })

    it('formatea segundos, minutos y horas según la magnitud', () => {
      expect(formatearDuracion(45)).toBe('45s')
      expect(formatearDuracion(90)).toBe('1m 30s')
      expect(formatearDuracion(120)).toBe('2m')
      expect(formatearDuracion(3660)).toBe('1h 1m')
      expect(formatearDuracion(7200)).toBe('2h')
    })
  })
})

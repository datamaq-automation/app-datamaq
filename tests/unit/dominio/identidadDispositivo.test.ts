import { describe, expect, it } from 'vitest'

import {
  coincideDispositivo,
  normalizarIdentificador,
} from '@/features/telemetria/dominio/identidadDispositivo'

describe('features/telemetria/dominio/identidadDispositivo', () => {
  describe('normalizarIdentificador', () => {
    it('elimina dos puntos, guiones y pasa a minúsculas', () => {
      expect(normalizarIdentificador('00:1A:2B:3C:4D:5E')).toBe('001a2b3c4d5e')
      expect(normalizarIdentificador('dev-garin-01')).toBe('devgarin01')
      expect(normalizarIdentificador('')).toBe('')
      expect(normalizarIdentificador(null)).toBe('')
    })
  })

  describe('coincideDispositivo', () => {
    const seleccionado = {
      id: 'dev-01',
      device_uid: '00:1A:2B:3C:4D:5E',
    }

    it('devuelve true si no hay dispositivo seleccionado (modo permisivo global)', () => {
      expect(coincideDispositivo(null, 'cualquiera')).toBe(true)
    })

    it('coincide exactamente por id o device_uid', () => {
      expect(coincideDispositivo(seleccionado, 'dev-01')).toBe(true)
      expect(coincideDispositivo(seleccionado, '00:1A:2B:3C:4D:5E')).toBe(true)
    })

    it('coincide por normalización de MAC (con/sin guiones o dos puntos)', () => {
      expect(coincideDispositivo(seleccionado, '001a2b3c4d5e')).toBe(true)
      expect(coincideDispositivo(seleccionado, '00-1A-2B-3C-4D-5E')).toBe(true)
    })

    it('rechaza identificadores distintos', () => {
      expect(coincideDispositivo(seleccionado, 'dev-02')).toBe(false)
      expect(coincideDispositivo(seleccionado, '00:1A:2B:3C:4D:99')).toBe(false)
    })
  })
})

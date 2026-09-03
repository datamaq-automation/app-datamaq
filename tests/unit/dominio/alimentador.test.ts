import { describe, expect, it } from 'vitest'

import {
  haySobrecarga,
  obtenerFactorPotenciaAlimentador,
  obtenerPotenciaActivaAlimentador,
  obtenerPotenciaReactivaAlimentador,
  promedioCorrienteFases,
} from '@/features/telemetria/dominio/alimentador'

describe('features/telemetria/dominio/alimentador', () => {
  describe('promedioCorrienteFases', () => {
    it('calcula el promedio de las fases válidas', () => {
      expect(promedioCorrienteFases([10, 20, 30])).toBe(20)
      expect(promedioCorrienteFases([10, null, 30])).toBe(20)
      expect(promedioCorrienteFases([null, undefined])).toBeNull()
    })
  })

  describe('haySobrecarga', () => {
    it('detecta sobrecarga si la corriente supera el calibre In', () => {
      expect(haySobrecarga(401, 400)).toBe(true)
      expect(haySobrecarga(400, 400)).toBe(false)
      expect(haySobrecarga(350, 400)).toBe(false)
    })

    it('no reporta sobrecarga si el interruptor está abierto o el dato es nulo', () => {
      expect(haySobrecarga(500, 400, true)).toBe(false)
      expect(haySobrecarga(null, 400)).toBe(false)
    })
  })

  describe('reglas de maniobra de corte', () => {
    it('devuelve 0 W, 0 VAR y 1.0 FP cuando el interruptor está abierto', () => {
      expect(obtenerPotenciaActivaAlimentador(true, 10000)).toBe(0)
      expect(obtenerPotenciaReactivaAlimentador(true, 5000)).toBe(0)
      expect(obtenerFactorPotenciaAlimentador(true, 0.7)).toBe(1.0)
    })

    it('preserva las lecturas cuando el interruptor está cerrado', () => {
      expect(obtenerPotenciaActivaAlimentador(false, 10000)).toBe(10000)
      expect(obtenerPotenciaReactivaAlimentador(false, 5000)).toBe(5000)
      expect(obtenerFactorPotenciaAlimentador(false, 0.88)).toBe(0.88)
    })
  })
})

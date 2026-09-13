import { describe, expect, it } from 'vitest'

import {
  cargaTransformador,
  corrienteBarra,
  dimensionarBancoCapacitores,
  potenciaAparente,
  sumarDemandaPlanta,
  verificarCoherenciaPotenciaTrifasica,
} from '@/features/telemetria/dominio/potencia'

describe('features/telemetria/dominio/potencia', () => {
  describe('potenciaAparente', () => {
    it('calcula S = sqrt(P^2 + Q^2)', () => {
      expect(potenciaAparente(300, 400)).toBe(500)
      expect(potenciaAparente(0, 0)).toBe(0)
    })
  })

  describe('cargaTransformador', () => {
    it('calcula porcentaje de carga sobre potencia kVA', () => {
      expect(cargaTransformador(500_000, 1000)).toBe(50)
      expect(cargaTransformador(1_000_000, 1000)).toBe(100)
      expect(cargaTransformador(500_000, 0)).toBe(0)
    })
  })

  describe('corrienteBarra', () => {
    it('calcula porcentaje de corriente sobre capacidad de barra (In)', () => {
      // S = sqrt(3) * 380 * I => I = S / (sqrt(3) * 380)
      const v = 380
      const inBarra = 1600
      const iTotalEsperada = 800
      const sVA = Math.sqrt(3) * v * iTotalEsperada
      const porcentaje = corrienteBarra(sVA, inBarra, v)
      expect(porcentaje).toBeCloseTo(50, 1)
      expect(corrienteBarra(sVA, 0, v)).toBe(0)
    })
  })

  describe('sumarDemandaPlanta', () => {
    it('suma potencias solo de interruptores cerrados', () => {
      const alimentadores = [
        {
          estado_interruptor: 'cerrado',
          telemetria_en_vivo: {
            instantanea: {
              potencia_activa_total_W: 300,
              potencia_reactiva_total_VAR: 400,
            },
          },
        },
        {
          estado_interruptor: 'abierto', // debe ignorarse
          telemetria_en_vivo: {
            instantanea: {
              potencia_activa_total_W: 1000,
              potencia_reactiva_total_VAR: 1000,
            },
          },
        },
        {
          estado_interruptor: 'cerrado',
          telemetria_en_vivo: {
            instantanea: {
              potencia_activa_total_W: 300,
              potencia_reactiva_total_VAR: 400,
            },
          },
        },
      ]

      const { pTotalW, qTotalVAR, sTotalVA } = sumarDemandaPlanta(alimentadores)
      expect(pTotalW).toBe(600)
      expect(qTotalVAR).toBe(800)
      expect(sTotalVA).toBe(1000)
    })
  })

  describe('dimensionarBancoCapacitores', () => {
    it('devuelve null si no requiere compensación', () => {
      expect(dimensionarBancoCapacitores(null)).toBeNull()
      expect(dimensionarBancoCapacitores({ requiere_compensacion: false })).toBeNull()
    })

    it('prioriza banco_sugerido_kvar cuando está presente', () => {
      const resultado = dimensionarBancoCapacitores({
        requiere_compensacion: true,
        banco_sugerido_kvar: 25,
        potencia_reactiva_a_compensar_kvar: 22.4,
      })
      expect(resultado).toEqual({
        tipo: 'banco',
        potenciaVAR: 25000,
        potenciaKvar: 25,
      })
    })

    it('usa potencia_reactiva_a_compensar_kvar como fallback si banco sugerido es nulo', () => {
      const resultado = dimensionarBancoCapacitores({
        requiere_compensacion: true,
        banco_sugerido_kvar: null,
        potencia_reactiva_a_compensar_kvar: 18.5,
      })
      expect(resultado).toEqual({
        tipo: 'qc',
        potenciaVAR: 18500,
        potenciaKvar: 18.5,
      })
    })
  })

  describe('verificarCoherenciaPotenciaTrifasica', () => {
    it('retorna esCoherente = true cuando P_total es la suma exacta de las tres fases', () => {
      const resultado = verificarCoherenciaPotenciaTrifasica({
        potencia_activa_total_W: 3000,
        fase_r: { net_active_power_W: 1000 },
        fase_s: { net_active_power_W: 1000 },
        fase_t: { net_active_power_W: 1000 },
      })
      expect(resultado.esCoherente).toBe(true)
      expect(resultado.pTotalW).toBe(3000)
      expect(resultado.pSumaFasesW).toBe(3000)
      expect(resultado.diferenciaRelativa).toBe(0)
    })

    it('retorna esCoherente = false cuando la suma de fases difiere más del 5% respecto a P_total', () => {
      const resultado = verificarCoherenciaPotenciaTrifasica({
        potencia_activa_total_W: 3000,
        fase_r: { net_active_power_W: 1000 },
        fase_s: { net_active_power_W: 1000 },
        fase_t: { net_active_power_W: 500 }, // Suma = 2500, Desfasaje = 500 (16.6%)
      })
      expect(resultado.esCoherente).toBe(false)
      expect(resultado.pTotalW).toBe(3000)
      expect(resultado.pSumaFasesW).toBe(2500)
      expect(resultado.diferenciaRelativa).toBeGreaterThan(0.05)
    })
  })
})

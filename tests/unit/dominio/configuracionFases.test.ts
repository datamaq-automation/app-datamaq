import { describe, expect, it } from 'vitest'

import {
  esInstalacionMonofasica,
  fasesInstaladas,
  tieneTiInstalado,
} from '@/features/telemetria/dominio/configuracionFases'

describe('features/telemetria/dominio/configuracionFases', () => {
  describe('tieneTiInstalado', () => {
    it('asume trifásico completo cuando no hay dato (fallback industrial)', () => {
      expect(tieneTiInstalado(null, 'R')).toBe(true)
      expect(tieneTiInstalado(undefined, 'S')).toBe(true)
      expect(tieneTiInstalado('', 'T')).toBe(true)
    })

    it('respeta la letra de fase presente en fases_con_ti, sin distinguir mayúsculas', () => {
      expect(tieneTiInstalado('R', 'R')).toBe(true)
      expect(tieneTiInstalado('r', 'R')).toBe(true)
      expect(tieneTiInstalado('R', 'S')).toBe(false)
      expect(tieneTiInstalado('R,S,T', 'T')).toBe(true)
    })
  })

  describe('fasesInstaladas', () => {
    it('devuelve las tres fases en orden R-S-T por defecto', () => {
      expect(fasesInstaladas(undefined)).toEqual(['R', 'S', 'T'])
    })

    it('devuelve solo la fase instalada en un medidor monofásico', () => {
      expect(fasesInstaladas('R')).toEqual(['R'])
    })

    it('devuelve las fases parciales instaladas sin importar el orden de la cadena', () => {
      expect(fasesInstaladas('T,R')).toEqual(['R', 'T'])
    })
  })

  describe('esInstalacionMonofasica', () => {
    it('es true con una sola fase con TI instalado (Powermeter domiciliario, D-16)', () => {
      expect(esInstalacionMonofasica('R')).toBe(true)
    })

    it('es false con el fallback trifásico (sin dato)', () => {
      expect(esInstalacionMonofasica(null)).toBe(false)
      expect(esInstalacionMonofasica(undefined)).toBe(false)
    })

    it('es false con dos o tres fases instaladas', () => {
      expect(esInstalacionMonofasica('R,S')).toBe(false)
      expect(esInstalacionMonofasica('R,S,T')).toBe(false)
    })
  })
})

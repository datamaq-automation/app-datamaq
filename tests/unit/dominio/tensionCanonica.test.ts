import { describe, expect, it } from 'vitest'

import {
  esMagnitudLinea,
  etiquetasTension,
  resolverNominalAplicable,
} from '@/features/telemetria/dominio/tensionCanonica'

describe('features/telemetria/dominio/tensionCanonica', () => {
  describe('esMagnitudLinea', () => {
    it('LINEA es true', () => {
      expect(esMagnitudLinea('LINEA')).toBe(true)
    })

    it('FASE, null y undefined son false', () => {
      expect(esMagnitudLinea('FASE')).toBe(false)
      expect(esMagnitudLinea(null)).toBe(false)
      expect(esMagnitudLinea(undefined)).toBe(false)
    })
  })

  describe('resolverNominalAplicable', () => {
    it('LINEA resuelve contra tension_nominal_V', () => {
      expect(resolverNominalAplicable('LINEA', 13200, 7621.02)).toBe(13200)
    })

    it('FASE o ausente resuelve contra tension_nominal_fase_V', () => {
      expect(resolverNominalAplicable('FASE', 13200, 7621.02)).toBe(7621.02)
      expect(resolverNominalAplicable(null, 13200, 7621.02)).toBe(7621.02)
      expect(resolverNominalAplicable(undefined, null, 7621.02)).toBe(7621.02)
    })

    it('LINEA sin nominal de línea devuelve null', () => {
      expect(resolverNominalAplicable('LINEA', null, 7621.02)).toBe(null)
    })
  })

  describe('etiquetasTension', () => {
    it('LINEA devuelve pares R-S / S-T / T-R', () => {
      expect(etiquetasTension('LINEA')).toEqual(['R-S', 'S-T', 'T-R'])
    })

    it('FASE o ausente devuelve fases R / S / T', () => {
      expect(etiquetasTension('FASE')).toEqual(['R', 'S', 'T'])
      expect(etiquetasTension(null)).toEqual(['R', 'S', 'T'])
    })
  })
})

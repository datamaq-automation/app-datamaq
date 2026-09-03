import { describe, expect, it } from 'vitest'

import {
  fusionarLecturaEnVivo,
  limiteInstantaneasParaVentana,
  podarPorVentana,
  type LecturaConOrigen,
} from '@/features/telemetria/dominio/ventanaTelemetria'
import { lecturaInstantanea } from '../../fixtures'

describe('features/telemetria/dominio/ventanaTelemetria', () => {
  const ahoraMs = new Date('2026-08-17T12:00:00Z').getTime()

  describe('podarPorVentana', () => {
    it('descarta lecturas fuera de la ventana horaria', () => {
      const vieja: LecturaConOrigen = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T09:00:00Z', // 3h atrás
      }
      const reciente: LecturaConOrigen = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T11:30:00Z', // 30min atrás
      }
      const resultado = podarPorVentana([vieja, reciente], 2, ahoraMs)
      expect(resultado).toHaveLength(1)
      expect(resultado[0]?.registrado_en).toBe('2026-08-17T11:30:00Z')
    })

    it('soporta ventanas sub-horarias como 15 minutos (0.25h)', () => {
      const fueraDeVentana: LecturaConOrigen = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T11:40:00Z', // 20min atrás respecto a 12:00
      }
      const dentroDeVentana: LecturaConOrigen = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T11:50:00Z', // 10min atrás respecto a 12:00
      }
      const resultado = podarPorVentana([fueraDeVentana, dentroDeVentana], 0.25, ahoraMs)
      expect(resultado).toHaveLength(1)
      expect(resultado[0]?.registrado_en).toBe('2026-08-17T11:50:00Z')
    })

    it('utiliza el timestamp más reciente como fallback de referencia si ahora se omite en datos históricos', () => {
      const vieja: LecturaConOrigen = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T10:00:00Z',
      }
      const reciente: LecturaConOrigen = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T11:55:00Z',
      }
      const resultado = podarPorVentana([vieja, reciente], 0.25)
      expect(resultado).toHaveLength(1)
      expect(resultado[0]?.registrado_en).toBe('2026-08-17T11:55:00Z')
    })
  })

  describe('limiteInstantaneasParaVentana', () => {
    it('devuelve 500 puntos para las ventanas de 15m, 2h y 24h', () => {
      expect(limiteInstantaneasParaVentana(0.25)).toBe(500)
      expect(limiteInstantaneasParaVentana(2)).toBe(500)
      expect(limiteInstantaneasParaVentana(24)).toBe(500)
    })

    it('devuelve 1000 puntos para la ventana semanal (168h)', () => {
      expect(limiteInstantaneasParaVentana(168)).toBe(1000)
    })
  })

  describe('fusionarLecturaEnVivo', () => {
    it('agrega la lectura con origen vivo si la lista está vacía', () => {
      const resultado = fusionarLecturaEnVivo([], lecturaInstantanea, 24, ahoraMs)
      expect(resultado).toHaveLength(1)
      expect(resultado[0]?.origen).toBe('vivo')
      expect(resultado[0]?.registrado_en).toBe(lecturaInstantanea.registrado_en)
    })

    it('no duplica si la lectura ya existe con el mismo registrado_en', () => {
      const base: LecturaConOrigen[] = [{ ...lecturaInstantanea, origen: 'historico' }]
      const resultado = fusionarLecturaEnVivo(base, lecturaInstantanea, 24, ahoraMs)
      expect(resultado).toHaveLength(1)
      expect(resultado[0]?.origen).toBe('historico')
    })

    it('ordena cronológicamente y poda lecturas viejas', () => {
      const lecturaVieja: LecturaConOrigen = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T08:00:00Z',
      }
      const lectura1: LecturaConOrigen = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T11:00:00Z',
      }
      const nuevaLectura = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T11:30:00Z',
      }

      const resultado = fusionarLecturaEnVivo([lecturaVieja, lectura1], nuevaLectura, 2, ahoraMs)
      expect(resultado.map((r) => r.registrado_en)).toEqual([
        '2026-08-17T11:00:00Z',
        '2026-08-17T11:30:00Z',
      ])
      expect(resultado[1]?.origen).toBe('vivo')
    })
  })
})

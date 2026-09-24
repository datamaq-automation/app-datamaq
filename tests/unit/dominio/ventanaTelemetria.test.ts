import { describe, expect, it } from 'vitest'

import {
  fusionarLecturaEnVivo,
  limiteInstantaneasParaVentana,
  podarPorVentana,
  obtenerGranularidadMinutos,
  agruparTelemetriaPorBuckets,
  diagnosticarAgrupacion,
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

    it('agrega la lectura con origen vivo si el valor recibido no es un array', () => {
      const resultado = fusionarLecturaEnVivo(
        null as unknown as LecturaConOrigen[],
        lecturaInstantanea,
        24,
        ahoraMs,
      )
      expect(resultado).toHaveLength(1)
      expect(resultado[0]?.origen).toBe('vivo')
    })
  })

  describe('obtenerGranularidadMinutos', () => {
    it('retorna la granularidad alineada a los bloques de facturación de la distribuidora', () => {
      expect(obtenerGranularidadMinutos(1)).toBe(5) // 1 hora -> 5 min (12 pts)
      expect(obtenerGranularidadMinutos(8)).toBe(15) // 8 horas -> 15 min (32 pts)
      expect(obtenerGranularidadMinutos(24)).toBe(15) // 24 horas -> 15 min (96 pts)
      expect(obtenerGranularidadMinutos(168)).toBe(240) // 7 días -> 4 horas (42 pts, sin cambios)
    })
  })

  describe('agruparTelemetriaPorBuckets', () => {
    it('agrupa y promedia lecturas dentro de buckets temporales según la ventana', () => {
      const p1: LecturaConOrigen = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T11:01:00Z',
        potencia_activa_total_W: 1000,
      }
      const p2: LecturaConOrigen = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T11:03:00Z',
        potencia_activa_total_W: 2000,
      }
      const p3: LecturaConOrigen = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T11:16:00Z',
        potencia_activa_total_W: 3000,
      }

      // Ventana 8 horas => buckets de 15 minutos (11:00..11:15 -> promedio (1000+2000)/2 = 1500; 11:15..11:30 -> 3000)
      const agrupados = agruparTelemetriaPorBuckets([p1, p2, p3], 8)
      expect(agrupados).toHaveLength(2)
      expect(agrupados[0]?.potencia_activa_total_W).toBe(1500)
      expect(agrupados[1]?.potencia_activa_total_W).toBe(3000)
    })

    it('mantiene la cantidad de puntos constante al agrupar lecturas continuas en vivo dentro del mismo bucket', () => {
      const base: LecturaConOrigen[] = [
        {
          ...lecturaInstantanea,
          registrado_en: '2026-08-17T11:00:05Z',
          potencia_activa_total_W: 1000,
          origen: 'vivo',
        },
      ]

      const nuevaMuestraMismoBucket: LecturaConOrigen = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T11:00:20Z',
        potencia_activa_total_W: 2000,
        origen: 'vivo',
      }

      // En ventana de 24 min (0.4h), el bucket es de 30 segundos (11:00:00 - 11:00:30)
      const agrupados = agruparTelemetriaPorBuckets([...base, nuevaMuestraMismoBucket], 0.4)
      expect(agrupados).toHaveLength(1)
      expect(agrupados[0]?.potencia_activa_total_W).toBe(1500)
      expect(agrupados[0]?.origen).toBe('vivo')
    })

    it('devuelve un array vacío si el valor recibido no es un array', () => {
      expect(agruparTelemetriaPorBuckets(null as unknown as LecturaConOrigen[], 8)).toEqual([])
    })

    it('ignora lecturas con timestamp inválido', () => {
      const valida: LecturaConOrigen = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T11:01:00Z',
        potencia_activa_total_W: 1000,
      }
      const invalida: LecturaConOrigen = {
        ...lecturaInstantanea,
        registrado_en: 'no-es-una-fecha',
        potencia_activa_total_W: 9999,
      }

      const agrupados = agruparTelemetriaPorBuckets([valida, invalida], 8)
      expect(agrupados).toHaveLength(1)
      expect(agrupados[0]?.potencia_activa_total_W).toBe(1000)
    })

    it('alinea los buckets de 24h a los cortes de facturación 00-14/15-29/30-44/45-59', () => {
      const antesDelCorte: LecturaConOrigen = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T11:14:59Z',
        potencia_activa_total_W: 100,
      }
      const despuesDelCorte: LecturaConOrigen = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T11:15:01Z',
        potencia_activa_total_W: 200,
      }

      // Cada bucket tiene una sola lectura, así que se conserva sin promediar (ver test de
      // "conserva un punto sin promediar..." más abajo); lo que se verifica acá es que caen en
      // buckets distintos en vez de colapsar en uno solo por estar a 2 segundos de diferencia.
      const agrupados = agruparTelemetriaPorBuckets([antesDelCorte, despuesDelCorte], 24)
      expect(agrupados).toHaveLength(2)
      expect(agrupados[0]?.registrado_en).toBe('2026-08-17T11:14:59Z')
      expect(agrupados[1]?.registrado_en).toBe('2026-08-17T11:15:01Z')
    })

    it('conserva un punto sin promediar cuando el bucket tiene una sola lectura', () => {
      const unica: LecturaConOrigen = {
        ...lecturaInstantanea,
        registrado_en: '2026-08-17T11:01:00Z',
        potencia_activa_total_W: 1234,
      }
      const agrupados = agruparTelemetriaPorBuckets([unica], 8)
      expect(agrupados).toHaveLength(1)
      expect(agrupados[0]).toEqual(unica)
    })
  })
})

describe('diagnosticarAgrupacion', () => {
  const base = Date.UTC(2026, 8, 12, 21, 0, 0)
  const cadaMin = (minutos: number[]): LecturaConOrigen[] =>
    minutos.map((m) => ({
      ...lecturaInstantanea,
      registrado_en: new Date(base + m * 60000).toISOString(),
    }))

  it('con cadencia uniforme de 10 min en 24 h reparte lecturas en buckets de 15 min', () => {
    const d = diagnosticarAgrupacion(cadaMin([0, 10, 20, 30, 40, 50, 60]), 24)
    expect(d.granularidadMin).toBe(15)
    expect(d.entrada).toBe(7)
    expect(d.buckets).toBe(5)
    expect(d.cadenciaMedianaMin).toBe(10)
    expect(d.huecoMaximoMin).toBe(10)
  })

  it('detecta ráfagas: 6 lecturas por hora concentradas en 5 min colapsan a 1 bucket por hora', () => {
    const d = diagnosticarAgrupacion(cadaMin([0, 1, 2, 3, 4, 5, 60, 61, 62, 63, 64, 65]), 24)
    expect(d.entrada).toBe(12)
    expect(d.buckets).toBe(2)
    expect(d.maxPorBucket).toBe(6)
    expect(d.bucketsConVarias).toBe(2)
    expect(d.huecoMaximoMin).toBe(55)
  })

  it('sin lecturas devuelve contadores en cero y cadencias nulas', () => {
    const d = diagnosticarAgrupacion([], 1)
    expect(d).toMatchObject({
      entrada: 0,
      buckets: 0,
      cadenciaMedianaMin: null,
      primeraLectura: null,
    })
  })
})

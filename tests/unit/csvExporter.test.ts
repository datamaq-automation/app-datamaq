import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  descargarCsv,
  exportarTelemetriaCsv,
  generarCsvTelemetria,
  generarNombreArchivoCsv,
  type LecturaCsvEntrada,
} from '@/shared/utils/csvExporter'

describe('csvExporter', () => {
  describe('generarCsvTelemetria', () => {
    it('genera archivo con prefijo BOM UTF-8 y encabezados requeridos', () => {
      const csv = generarCsvTelemetria([])
      expect(csv.startsWith('\uFEFF')).toBe(true)

      const lineas = csv.replace('\uFEFF', '').split('\r\n')
      expect(lineas[0]).toBe(
        'Fecha y Hora;Potencia Activa Total (kW);Potencia Reactiva Total (kVAr);Factor de Potencia;Tension Promedio (V);Corriente Promedio (A)',
      )
    })

    it('formatea y escala magnitudes a kW, kVAr con separador decimal coma', () => {
      const lecturas: LecturaCsvEntrada[] = [
        {
          registrado_en: '2026-11-09T14:30:00.000Z',
          potencia_activa_total_W: 45250,
          potencia_reactiva_total_VAR: 12100,
          factor_potencia_total: 0.96,
          fase_r: { voltage_V: 221.5, current_A: 68.2 },
          fase_s: { voltage_V: 220.0, current_A: 67.5 },
          fase_t: { voltage_V: 221.5, current_A: 68.3 },
        },
      ]

      const csv = generarCsvTelemetria(lecturas)
      const lineas = csv.replace('\uFEFF', '').split('\r\n')

      expect(lineas.length).toBe(2)
      const columnas = lineas[1]!.split(';')

      // Fecha y hora local
      expect(columnas[0]).toMatch(/\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/)
      // Potencia activa en kW (45250 W = 45,25 kW)
      expect(columnas[1]).toBe('45,25')
      // Potencia reactiva en kVAr (12100 VAR = 12,10 kVAr)
      expect(columnas[2]).toBe('12,10')
      // Factor de potencia
      expect(columnas[3]).toBe('0,96')
      // Tensión promedio ((221.5 + 220.0 + 221.5) / 3 = 221.00 V)
      expect(columnas[4]).toBe('221,00')
      // Corriente promedio ((68.2 + 67.5 + 68.3) / 3 = 68.00 A)
      expect(columnas[5]).toBe('68,00')
    })

    it('maneja valores nulos o incompletos emitiendo celdas vacías sin romper columnas', () => {
      const lecturas: LecturaCsvEntrada[] = [
        {
          registrado_en: '2026-11-09T15:00:00.000Z',
          potencia_activa_total_W: null,
          potencia_reactiva_total_VAR: null,
          factor_potencia_total: null,
          fase_r: null,
          fase_s: undefined,
        },
      ]

      const csv = generarCsvTelemetria(lecturas)
      const lineas = csv.replace('\uFEFF', '').split('\r\n')
      const columnas = lineas[1]!.split(';')

      expect(columnas.length).toBe(6)
      expect(columnas[1]).toBe('')
      expect(columnas[2]).toBe('')
      expect(columnas[3]).toBe('')
      expect(columnas[4]).toBe('')
      expect(columnas[5]).toBe('')
    })

    it('calcula tension y corriente promedio solo con fases validas disponibles', () => {
      const lecturas: LecturaCsvEntrada[] = [
        {
          registrado_en: '2026-11-09T16:00:00.000Z',
          potencia_activa_total_W: 10000,
          fase_r: { voltage_V: 230, current_A: 20 },
          fase_s: { voltage_V: null, current_A: null },
          fase_t: { voltage_V: 210, current_A: 10 },
        },
      ]

      const csv = generarCsvTelemetria(lecturas)
      const columnas = csv.replace('\uFEFF', '').split('\r\n')[1]!.split(';')

      // Tensión: (230 + 210) / 2 = 220,00
      expect(columnas[4]).toBe('220,00')
      // Corriente: (20 + 10) / 2 = 15,00
      expect(columnas[5]).toBe('15,00')
    })

    it('utiliza voltage_linea_V si las fases no tienen tension individual', () => {
      const lecturas: LecturaCsvEntrada[] = [
        {
          registrado_en: '2026-11-09T16:00:00.000Z',
          voltage_linea_V: 13200,
        },
      ]

      const csv = generarCsvTelemetria(lecturas)
      const columnas = csv.replace('\uFEFF', '').split('\r\n')[1]!.split(';')
      expect(columnas[4]).toBe('13200,00')
    })
  })

  describe('generarNombreArchivoCsv', () => {
    it('genera nombre con formato telemetria_<identificador>_<YYYYMMDD_HHmm>.csv', () => {
      const fecha = new Date(2026, 10, 9, 14, 35) // 9 de noviembre de 2026 14:35
      const nombre = generarNombreArchivoCsv('trafo_principal', fecha)
      expect(nombre).toBe('telemetria_trafo_principal_20261109_1435.csv')
    })

    it('sanitiza identificadores con espacios o caracteres especiales', () => {
      const fecha = new Date(2026, 10, 9, 8, 5)
      const nombre = generarNombreArchivoCsv('Medidor General #1 / Acometida', fecha)
      expect(nombre).toBe('telemetria_Medidor_General_1_Acometida_20261109_0805.csv')
    })

    it('utiliza fallback "general" si el identificador es vacio o nulo', () => {
      const fecha = new Date(2026, 10, 9, 12, 0)
      expect(generarNombreArchivoCsv('', fecha)).toBe('telemetria_general_20261109_1200.csv')
      expect(generarNombreArchivoCsv(null, fecha)).toBe('telemetria_general_20261109_1200.csv')
      expect(generarNombreArchivoCsv(undefined, fecha)).toBe('telemetria_general_20261109_1200.csv')
    })
  })

  describe('descargarCsv y exportarTelemetriaCsv', () => {
    beforeEach(() => {
      vi.stubGlobal('URL', {
        createObjectURL: vi.fn(() => 'blob:mock-url'),
        revokeObjectURL: vi.fn(),
      })
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('descargarCsv crea enlace en DOM, invoca click y remueve el enlace', () => {
      const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click')
      const appendSpy = vi.spyOn(document.body, 'appendChild')
      const removeSpy = vi.spyOn(document.body, 'removeChild')

      descargarCsv('contenido_csv', 'archivo_prueba.csv')

      expect(URL.createObjectURL).toHaveBeenCalled()
      expect(clickSpy).toHaveBeenCalled()
      expect(appendSpy).toHaveBeenCalled()
      expect(removeSpy).toHaveBeenCalled()
      expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
    })

    it('exportarTelemetriaCsv devuelve false y no descarga si la lista esta vacia', () => {
      const resultado = exportarTelemetriaCsv([])
      expect(resultado).toBe(false)
      expect(URL.createObjectURL).not.toHaveBeenCalled()
    })

    it('exportarTelemetriaCsv devuelve true y descarga si hay lecturas', () => {
      const lecturas: LecturaCsvEntrada[] = [
        {
          registrado_en: '2026-11-09T14:30:00.000Z',
          potencia_activa_total_W: 5000,
        },
      ]

      const resultado = exportarTelemetriaCsv(lecturas, { identificador: 'test' })
      expect(resultado).toBe(true)
      expect(URL.createObjectURL).toHaveBeenCalled()
    })
  })
})

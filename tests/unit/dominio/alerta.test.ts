import { describe, expect, it } from 'vitest'

import {
  esAdvertencia,
  esCritica,
  formatearDuracion,
  formatearHoraAlerta,
  formatearTipoAlerta,
  obtenerAccionRecomendada,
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

  describe('Alertas de Conectividad (D-09)', () => {
    it('identifica COMMUNICATION_LOST como alerta crítica de corte de comunicación', () => {
      const alerta = { ...alertaValida, tipo_alerta: 'COMMUNICATION_LOST', severidad: 'CRITICAL' }
      expect(esCritica(alerta.severidad)).toBe(true)
      expect(obtenerAccionRecomendada(alerta)).toContain('El medidor no se comunica')
    })

    it('identifica LINK_DEGRADED como advertencia de inestabilidad de enlace', () => {
      const alerta = { ...alertaValida, tipo_alerta: 'LINK_DEGRADED', severidad: 'WARNING' }
      expect(esAdvertencia(alerta.severidad)).toBe(true)
      expect(obtenerAccionRecomendada(alerta)).toContain('señal Wi-Fi')
    })
  })

  describe('obtenerFase', () => {
    it('usa el campo fase explícito si está presente y normaliza L1/L2/L3 a R/S/T', () => {
      expect(obtenerFase({ ...alertaValida, fase: 'T' })).toBe('T')
      expect(obtenerFase({ ...alertaValida, fase: 'L1' })).toBe('R')
      expect(obtenerFase({ ...alertaValida, fase: 'L2' })).toBe('S')
      expect(obtenerFase({ ...alertaValida, fase: 'L3' })).toBe('T')
    })

    it('infiere la fase desde el tipo_alerta o el mensaje cuando no hay campo fase', () => {
      expect(obtenerFase({ ...alertaValida, tipo_alerta: 'sobretension_r' })).toBe('R')
      expect(obtenerFase({ ...alertaValida, mensaje: 'Sobretensión en fase s' })).toBe('S')
      expect(obtenerFase({ ...alertaValida, tipo_alerta: 'corriente_t' })).toBe('T')
      expect(obtenerFase({ ...alertaValida, mensaje: 'Falla en el neutro' })).toBe('N')
      expect(obtenerFase({ ...alertaValida, tipo_alerta: 'cruce_ti_fase_l1' })).toBe('R')
    })

    it('infiere 3F para tipos trifásicos consolidados y nuevas alertas de red', () => {
      expect(obtenerFase({ ...alertaValida, tipo_alerta: 'factor_potencia' })).toBe('3F')
      expect(obtenerFase({ ...alertaValida, tipo_alerta: 'desbalance_vur' })).toBe('3F')
      expect(obtenerFase({ ...alertaValida, tipo_alerta: 'secuencia_fases_inversa' })).toBe('3F')
      expect(obtenerFase({ ...alertaValida, tipo_alerta: 'sobrecompensacion_reactiva' })).toBe('3F')
    })

    it('devuelve null cuando no puede inferir ninguna fase', () => {
      expect(
        obtenerFase({ ...alertaValida, tipo_alerta: 'temperatura', mensaje: 'Alerta genérica' }),
      ).toBe(null)
    })
  })

  describe('obtenerAccionRecomendada', () => {
    it('recomienda acciones para alertas de diagnóstico eléctrico crítico o advertencia', () => {
      expect(obtenerAccionRecomendada({ ...alertaValida, tipo_alerta: 'CRUCE_TI_FASE' })).toBe(
        'Si se repite, avisanos. No abras el tablero: eso lo hace solo personal electricista habilitado.',
      )

      expect(
        obtenerAccionRecomendada({ ...alertaValida, tipo_alerta: 'DESBALANCE_CORRIENTE_CRITICAL' }),
      ).toContain('Desbalance crítico (>40%)')

      expect(
        obtenerAccionRecomendada({ ...alertaValida, tipo_alerta: 'DESBALANCE_CORRIENTE' }),
      ).toContain('Desbalance moderado (>25%)')

      expect(
        obtenerAccionRecomendada({ ...alertaValida, tipo_alerta: 'SECUENCIA_FASES_INVERSA' }),
      ).toContain('Secuencia angular inversa')

      expect(
        obtenerAccionRecomendada({ ...alertaValida, tipo_alerta: 'SOBRECOMPENSACION_REACTIVA' }),
      ).toContain('Banco de capacitores sobredimensionado o con pasos encendidos en vacío.')
    })

    it.each(['TI_DESCONECTADO', 'TI_INVERTIDO', 'TIS_EN_MISMA_FASE', 'POTENCIA_NEGATIVA'])(
      '%s avisa que no se abra el tablero',
      (tipo_alerta) => {
        expect(obtenerAccionRecomendada({ ...alertaValida, tipo_alerta })).toContain(
          'No abras el tablero',
        )
      },
    )

    it('no repite lo que el mensaje ya dice', () => {
      const mensaje =
        'Posible TI desconectado. Si se repite, avisanos. No abras el tablero: eso lo hace solo personal electricista habilitado.'
      expect(
        obtenerAccionRecomendada({ ...alertaValida, tipo_alerta: 'TI_DESCONECTADO', mensaje }),
      ).toBeNull()
      expect(
        obtenerAccionRecomendada({ ...alertaValida, tipo_alerta: 'DESBALANCE_CORRIENTE', mensaje }),
      ).toBe('Desbalance moderado (>25%): el consumo está mal repartido entre las fases.')
    })

    it('devuelve null si el tipo de alerta no tiene acción recomendada predefinida', () => {
      expect(
        obtenerAccionRecomendada({ ...alertaValida, tipo_alerta: 'VOLTAJE_FUERA_DE_RANGO' }),
      ).toBeNull()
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

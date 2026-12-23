import { describe, expect, it } from 'vitest'

import {
  calcularUmbralWatts,
  esNodoAcometidaMT,
  formatearTituloPotencia,
  tieneDemandaMensualNodo,
} from '@/features/telemetria/dominio/dashboardNiveles'

describe('features/telemetria/dominio/dashboardNiveles', () => {
  it('formatearTituloPotencia cubre rangos en vivo e histórico', () => {
    expect(formatearTituloPotencia(null, 1)).toBe('Potencia activa (última hora)')
    expect(formatearTituloPotencia(null, 8)).toBe('Potencia activa (últimas 8 horas)')
    expect(formatearTituloPotencia(null, 24)).toBe('Potencia activa (últimas 24 horas)')
    expect(formatearTituloPotencia(null, 168)).toBe('Potencia activa (últimos 7 días)')
    expect(formatearTituloPotencia(new Date('2026-11-01T12:00:00Z'), 24)).toContain(
      'Potencia activa (',
    )
  })

  it('calcularUmbralWatts convierte kW positivos a Watts y retorna null en otro caso', () => {
    expect(calcularUmbralWatts(150)).toBe(150000)
    expect(calcularUmbralWatts(0)).toBeNull()
    expect(calcularUmbralWatts(null)).toBeNull()
  })

  it('esNodoAcometidaMT detecta acometida en nivel MT', () => {
    expect(
      esNodoAcometidaMT(
        [
          {
            id: 'n1',
            nombre: 'Acometida',
            device_id: null,
            tipo: 'acometida',
            nivel_tension: 'MT',
            parent_id: null,
            es_virtual: false,
            orden: 0,
          },
        ],
        'n1',
      ),
    ).toBe(true)
    expect(esNodoAcometidaMT([], 'n1')).toBe(false)
    expect(esNodoAcometidaMT([], null)).toBe(false)
  })

  it('tieneDemandaMensualNodo detecta presencia de potencia contratada o adquirida', () => {
    expect(tieneDemandaMensualNodo(null)).toBe(false)
    expect(
      tieneDemandaMensualNodo({
        potencia_contratada_punta_kw: 120,
      } as Parameters<typeof tieneDemandaMensualNodo>[0]),
    ).toBe(true)
  })
})

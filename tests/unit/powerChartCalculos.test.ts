import { describe, expect, it } from 'vitest'

import {
  calcularMarcasXPotencia,
  calcularValorMaximoPotencia,
  construirPuntosSeriePotencia,
  formatearEjeXPotencia,
  formatearTooltipFechaPotencia,
} from '@/features/telemetria/dominio/powerChartCalculos'
import type { LecturaConOrigen } from '@/features/telemetria/stores/telemetria'
import { crearLayoutGrafico } from '@/shared/charts/layout'

const lecturaBase = (iso: string, totalW: number): LecturaConOrigen => ({
  dispositivo_id: 'dev-1',
  registrado_en: iso,
  potencia_activa_total_W: totalW,
  potencia_reactiva_total_VAR: 0,
  potencia_aparente_total_VA: totalW,
  factor_potencia_total: 1,
  fase_r: {
    voltage_V: 220,
    current_A: 10,
    net_active_power_W: totalW / 3,
    net_reactive_power_VAR: 0,
    net_apparent_power_VA: totalW / 3,
    power_factor: 1,
  },
  fase_s: {
    voltage_V: 220,
    current_A: 10,
    net_active_power_W: totalW / 3,
    net_reactive_power_VAR: 0,
    net_apparent_power_VA: totalW / 3,
    power_factor: 1,
  },
  fase_t: {
    voltage_V: 220,
    current_A: 10,
    net_active_power_W: totalW / 3,
    net_reactive_power_VAR: 0,
    net_apparent_power_VA: totalW / 3,
    power_factor: 1,
  },
  origen: 'historico',
})

describe('features/telemetria/dominio/powerChartCalculos', () => {
  it('calcularValorMaximoPotencia retorna 1000 sin lecturas ni referencia', () => {
    expect(
      calcularValorMaximoPotencia({
        lecturasVisibles: [],
        potenciaReferenciaW: null,
        incluirUmbralesEnEscala: false,
        umbralPuntaW: null,
        umbralFueraPuntaW: null,
        verTotal: true,
        verFaseR: false,
        verFaseS: false,
        verFaseT: false,
      }),
    ).toBe(1000)
  })

  it('calcularValorMaximoPotencia incluye umbral cuando incluirUmbralesEnEscala es true', () => {
    const max = calcularValorMaximoPotencia({
      lecturasVisibles: [lecturaBase('2026-11-01T10:00:00Z', 12000)],
      potenciaReferenciaW: null,
      incluirUmbralesEnEscala: true,
      umbralPuntaW: 45000,
      umbralFueraPuntaW: 30000,
      verTotal: true,
      verFaseR: false,
      verFaseS: false,
      verFaseT: false,
    })
    expect(max).toBeGreaterThanOrEqual(45000)
  })

  it('formatearEjeXPotencia y formatearTooltipFechaPotencia toleran entradas vacías/inválidas', () => {
    expect(formatearEjeXPotencia(undefined, 0, 1000)).toBe('')
    expect(formatearEjeXPotencia('no-fecha', 0, 1000)).toBe('')
    expect(formatearTooltipFechaPotencia(undefined)).toBe('')
    expect(formatearTooltipFechaPotencia('invalida')).toBe('')
    expect(formatearTooltipFechaPotencia('2026-11-01T14:30:00Z')).toMatch(/\d{2}:\d{2}/)
  })

  it('calcularMarcasXPotencia genera 5 marcas para múltiples lecturas y 1 para lectura única', () => {
    const lecturas = [
      lecturaBase('2026-11-01T10:00:00Z', 1000),
      lecturaBase('2026-11-01T11:00:00Z', 2000),
    ]
    const marcas5 = calcularMarcasXPotencia(lecturas, 0, 3_600_000, (t) => t)
    expect(marcas5).toHaveLength(5)
    const marcas1 = calcularMarcasXPotencia([lecturas[0]!], 0, 3_600_000, (t) => t)
    expect(marcas1).toHaveLength(1)
  })

  it('construirPuntosSeriePotencia genera pares x,y formateados', () => {
    const layout = crearLayoutGrafico({
      ancho: 600,
      alto: 260,
      paddingTop: 20,
      paddingBottom: 35,
      paddingLeft: 55,
      paddingRight: 20,
    })
    const puntos = construirPuntosSeriePotencia(
      [lecturaBase('2026-11-01T10:00:00Z', 500)],
      (l) => l.potencia_activa_total_W,
      () => 100,
      1000,
      layout,
    )
    expect(puntos).toMatch(/^100\.0,\d+\.\d+$/)
  })
})

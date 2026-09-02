import { describe, expect, it } from 'vitest'

import { TelemetriaLatestSchema } from '@/core/schemas/telemetria'

/**
 * Payload real del medidor AA:BB:CC:DD:EE:FF (lectura del 2026-09-01 23:20 UTC) tal como lo emite
 * el backend tras el cambio de contrato v1.8.0. Es el caso que hoy rompía la SPA.
 */
const faseVacia = {
  voltage_V: 228.1,
  current_A: 0.02,
  net_active_power_W: 1.0,
  net_reactive_power_VAR: 0.0,
  net_apparent_power_VA: 4.56,
  power_factor: 0.22,
}

const latestReal = {
  device_id: 'AA:BB:CC:DD:EE:FF',
  instantanea: {
    id: 90210,
    dispositivo_id: 'AA:BB:CC:DD:EE:FF',
    registrado_en: '2026-09-01T23:20:00Z',
    fase_r: {
      voltage_V: 227.7,
      current_A: 0.9,
      net_active_power_W: 147.0,
      net_reactive_power_VAR: -51.0,
      net_apparent_power_VA: 204.93,
      power_factor: 0.72,
    },
    fase_s: faseVacia,
    fase_t: faseVacia,
    potencia_activa_total_W: 149.0,
    potencia_reactiva_total_VAR: -51.0,
    potencia_aparente_total_VA: 227.78,
    factor_potencia_total: 0.65,
    analitica: {
      requiere_compensacion: false,
      potencia_reactiva_a_compensar_kvar: null,
      banco_sugerido_kvar: null,
      penalizacion_estimada_ars: null,
      desbalance_tension_porcentaje: 0.28,
      desbalance_corriente_porcentaje: null,
      estado_fp: 'PENALIZADO',
      estado_tension: 'NORMAL',
    },
  },
  energia: null,
}

describe('contrato de telemetría v1.8.0', () => {
  it('parsea la lectura real del medidor con abstenciones y estados nuevos', () => {
    const parseado = TelemetriaLatestSchema.parse(latestReal)
    expect(parseado.instantanea?.factor_potencia_total).toBe(0.65)
    // S = V·I, no hypot(P,Q): 227.7 * 0.9 = 204.93 (hypot habría dado 155.6)
    expect(parseado.instantanea?.fase_r.net_apparent_power_VA).toBe(204.93)
    expect(parseado.instantanea?.analitica?.desbalance_corriente_porcentaje).toBeNull()
    expect(parseado.instantanea?.analitica?.banco_sugerido_kvar).toBeNull()
  })

  it('acepta SIN_DATOS en ambos estados sin tumbar la lectura', () => {
    const sinMedicion = {
      ...latestReal,
      instantanea: {
        ...latestReal.instantanea,
        factor_potencia_total: null,
        analitica: {
          ...latestReal.instantanea.analitica,
          estado_fp: 'SIN_DATOS',
          estado_tension: 'SIN_DATOS',
        },
      },
    }
    const parseado = TelemetriaLatestSchema.parse(sinMedicion)
    expect(parseado.instantanea?.analitica?.estado_fp).toBe('SIN_DATOS')
    expect(parseado.instantanea?.analitica?.estado_tension).toBe('SIN_DATOS')
  })

  it('interpreta registrado_en como UTC gracias al sufijo Z', () => {
    const parseado = TelemetriaLatestSchema.parse(latestReal)
    const instante = new Date(parseado.instantanea?.registrado_en ?? '')
    expect(instante.toISOString()).toBe('2026-09-01T23:20:00.000Z')
    // 23:20 UTC son las 20:20 en Argentina (UTC-3), no las 11:20 ni las 23:20 locales.
    expect(instante.getTime()).toBe(Date.UTC(2026, 8, 1, 23, 20, 0))
  })
})

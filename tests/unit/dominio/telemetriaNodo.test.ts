import { describe, expect, it } from 'vitest'

import type { NodoResumenHistoricoItem } from '@/core/types/plantaUnifilar'
import {
  nodoHistoricoALectura,
  nodoHistoricoALecturas,
} from '@/features/telemetria/dominio/telemetriaNodo'

const itemReal: NodoResumenHistoricoItem = {
  momento: '2026-09-06T21:05:00Z',
  potencia_activa_total_w: 1739,
  potencia_reactiva_total_var: -13,
  potencia_aparente_total_va: 1739.05,
  factor_desplazamiento_total: 1.0,
  dispositivos_sin_dato: [],
}

describe('features/telemetria/dominio/telemetriaNodo', () => {
  it('mapea momento -> registrado_en y las potencias totales tal cual', () => {
    const lectura = nodoHistoricoALectura(itemReal, 'nodo-total-planta')

    expect(lectura.dispositivo_id).toBe('nodo-total-planta')
    expect(lectura.registrado_en).toBe('2026-09-06T21:05:00Z')
    expect(lectura.potencia_activa_total_W).toBe(1739)
    expect(lectura.potencia_reactiva_total_VAR).toBe(-13)
    expect(lectura.potencia_aparente_total_VA).toBe(1739.05)
  })

  it('deja las fases R/S/T vacías: un nodo agregado no tiene desglose por fase', () => {
    const lectura = nodoHistoricoALectura(itemReal, 'nodo-total-planta')

    expect(lectura.fase_r.net_active_power_W).toBeNull()
    expect(lectura.fase_s.net_active_power_W).toBeNull()
    expect(lectura.fase_t.net_active_power_W).toBeNull()
  })

  it('nunca mapea factor_desplazamiento_total a factor_potencia_total (no son la misma magnitud)', () => {
    const lectura = nodoHistoricoALectura(itemReal, 'nodo-total-planta')

    expect(lectura.factor_potencia_total).toBeNull()
  })

  it('nodoHistoricoALecturas mapea una lista completa preservando el orden', () => {
    const items: NodoResumenHistoricoItem[] = [
      itemReal,
      { ...itemReal, momento: '2026-09-06T21:10:00Z', potencia_activa_total_w: 1759 },
    ]

    const lecturas = nodoHistoricoALecturas(items, 'nodo-total-planta')

    expect(lecturas).toHaveLength(2)
    expect(lecturas[1]?.potencia_activa_total_W).toBe(1759)
    expect(lecturas.every((l) => l.dispositivo_id === 'nodo-total-planta')).toBe(true)
  })
})

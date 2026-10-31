import { describe, expect, it } from 'vitest'
import { parsearAreasTolerante } from '@/core/services/telemetry'

// #101 (CU3): una zona malformada no debe descartar la jerarquía entera de la planta.
function area(overrides: Record<string, unknown> = {}) {
  return {
    area_id: 'zone-ok',
    nombre: 'Zona',
    superficie_m2: null,
    lineas_count: 0,
    dispositivos_activos_count: 0,
    dispositivos_total_count: 0,
    carga_promedio_kw: 0,
    dispositivo_ids: [],
    coordenadas_layout: null,
    ...overrides,
  }
}

describe('parsearAreasTolerante (#101 CU3)', () => {
  it('descarta solo la zona malformada y conserva las demás', () => {
    const r = parsearAreasTolerante({
      planta_id: 'planta-1',
      superficie_total_m2: null,
      areas: [
        area({ area_id: 'zone-a' }),
        area({ area_id: 'zone-rota', lineas_count: 'x' }),
        area({ area_id: 'zone-b' }),
      ],
    })
    expect(r.areas.map((a) => a.area_id)).toEqual(['zone-a', 'zone-b'])
    expect(r.planta_id).toBe('planta-1')
  })

  it('sigue fallando si la respuesta no es una planta válida', () => {
    expect(() => parsearAreasTolerante('no-es-una-planta')).toThrow()
  })
})

import { describe, expect, it } from 'vitest'

import { PlantaAreasSchema } from '@/core/schemas/plantaAreas'

// Contrato con datamaq-telemetry (#101): `coordenadas_layout` es null cuando la zona no tiene
// coordenadas. Antes, `parsearSeguro` lanzaba y tiraba el Promise.all de la jerarquía entera.
function area(coordenadas: unknown) {
  return {
    area_id: 'zone-sin-plano',
    nombre: 'Sala sin coordenadas',
    superficie_m2: null,
    lineas_count: 0,
    dispositivos_activos_count: 0,
    dispositivos_total_count: 0,
    carga_promedio_kw: 0,
    dispositivo_ids: [],
    coordenadas_layout: coordenadas,
  }
}

describe('planta/areas con zonas sin coordenadas (#101)', () => {
  it('acepta una zona con coordenadas_layout null sin rechazar la respuesta', () => {
    const r = PlantaAreasSchema.safeParse({
      planta_id: 'planta-1',
      superficie_total_m2: null,
      areas: [area(null)],
    })
    expect(r.success).toBe(true)
  })

  it('la zona sin coordenadas sigue en la lista, junto a una con coordenadas', () => {
    const conPlano = {
      ...area({ x_porcentaje: 10, y_porcentaje: 10, ancho_porcentaje: 80, alto_porcentaje: 80 }),
      area_id: 'zone-con-plano',
    }
    const r = PlantaAreasSchema.parse({
      planta_id: 'planta-1',
      superficie_total_m2: null,
      areas: [area(null), conPlano],
    })
    expect(r.areas).toHaveLength(2)
    expect(r.areas[0]?.coordenadas_layout).toBeNull()
    expect(r.areas[1]?.coordenadas_layout?.x_porcentaje).toBe(10)
  })

  it('sigue rechazando coordenadas con forma inválida (no es un null disfrazado)', () => {
    const r = PlantaAreasSchema.safeParse({
      planta_id: 'planta-1',
      superficie_total_m2: null,
      areas: [area({ x_porcentaje: 'diez' })],
    })
    expect(r.success).toBe(false)
  })
})

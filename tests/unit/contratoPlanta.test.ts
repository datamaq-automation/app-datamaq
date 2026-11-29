import { describe, expect, it } from 'vitest'

import { PlantaSchema } from '@/core/schemas/planta'

// Forma de `PlantaResponseDTO` (datamaq-telemetry, src/application/dtos/organizacion_dto.py),
// que es lo que devuelve GET /api/v1/plantas. Armado desde los campos del DTO.
function plantaDelBackend(sobrescribir: Record<string, unknown> = {}) {
  return {
    id: 'planta-beta',
    organizacion_id: 'org-1',
    nombre: 'Planta Beta',
    slug: 'planta-beta',
    direccion: null,
    latitud: null,
    longitud: null,
    creado_en: '2026-09-01T00:00:00Z',
    actualizado_en: '2026-09-01T00:00:00Z',
    ...sobrescribir,
  }
}

describe('contrato GET /api/v1/plantas → PlantaSchema', () => {
  it('parsea la respuesta del DTO (sin categoria_tarifaria)', () => {
    expect(PlantaSchema.safeParse(plantaDelBackend()).success).toBe(true)
  })

  it('acepta una categoria_tarifaria con nomenclatura de tensión (T3-MT)', () => {
    expect(PlantaSchema.safeParse(plantaDelBackend({ categoria_tarifaria: 'T3-MT' })).success).toBe(
      true,
    )
  })

  it('acepta categoria_tarifaria nula', () => {
    expect(PlantaSchema.safeParse(plantaDelBackend({ categoria_tarifaria: null })).success).toBe(
      true,
    )
  })
})

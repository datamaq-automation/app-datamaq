import { describe, expect, it } from 'vitest'

import { CRITERIOS_NORMATIVOS } from '@/features/telemetria/content/criteriosNormativos'

describe('features/telemetria/content/criteriosNormativos', () => {
  it('exporta la lista de 4 criterios normativos requeridos', () => {
    expect(CRITERIOS_NORMATIVOS.length).toBeGreaterThanOrEqual(4)

    const ids = CRITERIOS_NORMATIVOS.map((c) => c.id)
    expect(ids).toContain('factor-potencia')
    expect(ids).toContain('tension-suministro')
    expect(ids).toContain('desbalance-fases')
    expect(ids).toContain('codigo-conductores')
  })

  it('cada criterio tiene estructura válida con título, norma, límite y descripción', () => {
    for (const c of CRITERIOS_NORMATIVOS) {
      expect(c.id).toBeTruthy()
      expect(c.numero).toBeGreaterThan(0)
      expect(c.titulo).toBeTruthy()
      expect(c.norma).toBeTruthy()
      expect(c.limiteBadge).toBeTruthy()
      expect(c.colorClase).toBeTruthy()
      expect(c.descripcion).toBeTruthy()
    }
  })

  it('el criterio de conductores incluye las 4 fases R, S, T, N con colores IRAM', () => {
    const conductores = CRITERIOS_NORMATIVOS.find((c) => c.id === 'codigo-conductores')
    expect(conductores).toBeDefined()
    expect(conductores?.conductores?.length).toBe(4)

    const letras = conductores?.conductores?.map((cond) => cond.fase)
    expect(letras).toEqual(['R', 'S', 'T', 'N'])
  })
})

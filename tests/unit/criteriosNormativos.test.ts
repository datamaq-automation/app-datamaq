import { describe, expect, it } from 'vitest'

import { CRITERIOS_NORMATIVOS } from '@/features/telemetria/content/criteriosNormativos'

describe('features/telemetria/content/criteriosNormativos', () => {
  it('exporta la lista de 5 criterios normativos requeridos', () => {
    expect(CRITERIOS_NORMATIVOS.length).toBeGreaterThanOrEqual(5)

    const ids = CRITERIOS_NORMATIVOS.map((c) => c.id)
    expect(ids).toContain('factor-potencia')
    expect(ids).toContain('tension-suministro')
    expect(ids).toContain('desbalance-fases')
    expect(ids).toContain('codigo-conductores')
    expect(ids).toContain('distorsion-armonica')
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

  it('el criterio de distorsión armónica incluye límites IEEE 519 y puntos de riesgo', () => {
    const thd = CRITERIOS_NORMATIVOS.find((c) => c.id === 'distorsion-armonica')
    expect(thd).toBeDefined()
    expect(thd?.norma).toContain('IEEE 519')
    expect(thd?.limiteBadge).toContain('5.0%')
    expect(thd?.puntosDetalle && thd.puntosDetalle.length >= 3).toBe(true)
  })

  it('el criterio de conductores incluye las 4 fases R, S, T, N con colores IRAM', () => {
    const conductores = CRITERIOS_NORMATIVOS.find((c) => c.id === 'codigo-conductores')
    expect(conductores).toBeDefined()
    expect(conductores?.conductores?.length).toBe(4)

    const letras = conductores?.conductores?.map((cond) => cond.fase)
    expect(letras).toEqual(['R', 'S', 'T', 'N'])
  })

  it('el criterio de factor de potencia cita la Res. ENRE 628/2024 y menciona Edenor y Edesur (#63)', () => {
    const fp = CRITERIOS_NORMATIVOS.find((c) => c.id === 'factor-potencia')
    expect(fp).toBeDefined()
    expect(fp?.norma).toContain('Res. ENRE 628/2024 (derogatoria de la 85/2024)')
    expect(fp?.descripcion).toContain('Edenor y Edesur')
    expect(fp?.descripcion).toContain('cuadro tarifario')
  })
})

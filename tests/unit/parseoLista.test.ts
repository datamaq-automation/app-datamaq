import { afterEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

import { parsearLista } from '@/core/schemas/parseo'

const EsquemaEjemplo = z.object({
  id: z.string(),
  tipo: z.enum(['T1-R', 'T2']),
  activo: z.boolean(),
})

describe('core/schemas/parseo — parsearLista', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('devuelve solo los ítems válidos sin loguear cuando todos pasan', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const validos = parsearLista(EsquemaEjemplo, [{ id: 'a', tipo: 'T2', activo: true }], 'x')
    expect(validos).toHaveLength(1)
    expect(warn).not.toHaveBeenCalled()
  })

  it('un solo log agrupado con todas las causas de descarte, no solo la primera', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const datos = [
      { id: 'a', tipo: 'T2', activo: true },
      { id: 'b', tipo: 'T3-MT', activo: true }, // falla por enum en `tipo`
      { id: 'c', tipo: 'T2', activo: 'si' }, // falla por tipo en `activo`
      { id: 'd', tipo: 'T9', activo: true }, // otro enum fallido
    ]

    const validos = parsearLista(EsquemaEjemplo, datos, 'dispositivos')

    expect(validos.map((v) => v.id)).toEqual(['a'])
    expect(warn).toHaveBeenCalledTimes(1)
    const [, contexto, metadatos] = warn.mock.calls[0]!
    expect(contexto).toBe('contrato:items_descartados')
    expect(metadatos).toMatchObject({ contexto: 'dispositivos', descartados: 3, total: 4 })
    const issues = (metadatos as { issues: Array<{ campo: string; cantidad: number }> }).issues
    expect(issues.find((i) => i.campo === 'tipo')?.cantidad).toBe(2)
    expect(issues.find((i) => i.campo === 'activo')?.cantidad).toBe(1)
  })
})

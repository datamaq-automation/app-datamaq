import { describe, expect, it } from 'vitest'

import {
  CLAVES_BLOQUE_CANVAS,
  ItemCanvasSchema,
  ModeloNegocioSchema,
  TEXTO_ITEM_CANVAS_MAX,
  type BloqueCanvas,
} from '@/core/schemas/modeloNegocio'

const bloquesVacios = (): BloqueCanvas[] =>
  CLAVES_BLOQUE_CANVAS.map((clave) => ({ clave, items: [] }))

describe('core/schemas/modeloNegocio (provisorio)', () => {
  it('define exactamente los 9 bloques del Business Model Canvas', () => {
    expect([...CLAVES_BLOQUE_CANVAS]).toEqual([
      'segmentos_clientes',
      'propuesta_valor',
      'canales',
      'relacion_clientes',
      'fuentes_ingreso',
      'recursos_clave',
      'actividades_clave',
      'socios_clave',
      'estructura_costos',
    ])
  })

  it('acepta un modelo con los 9 bloques vacíos (estado inicial)', () => {
    expect(ModeloNegocioSchema.safeParse(bloquesVacios()).success).toBe(true)
  })

  it('rechaza un modelo con menos de 9 bloques', () => {
    const incompleto = bloquesVacios().slice(0, 8)
    expect(ModeloNegocioSchema.safeParse(incompleto).success).toBe(false)
  })

  it('rechaza una clave de bloque fuera de las 9 del canvas', () => {
    const bloques = bloquesVacios()
    const invalido = { clave: 'sgen_catalogo', items: [] }
    expect(ModeloNegocioSchema.safeParse([invalido, ...bloques.slice(1)]).success).toBe(false)
  })

  it('valida ítems: texto no vacío y dentro del máximo', () => {
    expect(ItemCanvasSchema.safeParse({ id: '1', texto: 'Pymes industriales' }).success).toBe(true)
    expect(ItemCanvasSchema.safeParse({ id: '1', texto: '' }).success).toBe(false)
    expect(
      ItemCanvasSchema.safeParse({ id: '1', texto: 'x'.repeat(TEXTO_ITEM_CANVAS_MAX + 1) }).success,
    ).toBe(false)
    expect(ItemCanvasSchema.safeParse({ id: '', texto: 'algo' }).success).toBe(false)
  })
})

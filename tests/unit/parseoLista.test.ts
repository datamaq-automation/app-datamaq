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

  describe('lista inválida (#105): el log dice qué llegó sin exponer datos', () => {
    /** Ejecuta `parsearLista` con un dato que no es lista y devuelve lo que se logueó. */
    function recibirNoLista(dato: unknown): {
      metadatos: Record<string, unknown>
      volcado: string
    } {
      vi.restoreAllMocks() // cada llamada cuenta desde cero, aunque el test invoque el helper más de una vez
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})

      expect(() => parsearLista(EsquemaEjemplo, dato, 'plantas')).toThrow(
        'Respuesta inesperada del backend (plantas)',
      )

      expect(error).toHaveBeenCalledTimes(1)
      const [, contexto, metadatos] = error.mock.calls[0]!
      expect(contexto).toBe('contrato:lista_invalida')
      return {
        metadatos: metadatos as Record<string, unknown>,
        volcado: JSON.stringify(error.mock.calls[0]!.slice(1)),
      }
    }

    it('con un string HTML loguea pareceHtml=true, largo, primerCaracter y una vista previa de 120 caracteres', () => {
      const html = `  <!DOCTYPE html><html><head><title>${'x'.repeat(300)}</title></head></html>`

      const { metadatos } = recibirNoLista(html)

      expect(metadatos).toMatchObject({
        contexto: 'plantas',
        tipoRecibido: 'string',
        pareceHtml: true,
        largo: html.length,
        primerCaracter: '<',
        vistaPrevia: html.slice(0, 120),
      })
    })

    it('con un string que no es HTML loguea largo y primerCaracter y no incluye vistaPrevia ni contenido', () => {
      const jsonTruncado =
        '[{"id":"p1","nombre":"Planta Localidad Norte","email":"operador@cliente.com'

      const { metadatos, volcado } = recibirNoLista(jsonTruncado)

      expect(metadatos).toMatchObject({
        tipoRecibido: 'string',
        pareceHtml: false,
        largo: jsonTruncado.length,
        primerCaracter: '[',
      })
      expect(metadatos).not.toHaveProperty('vistaPrevia')
      expect(volcado).not.toContain('Localidad Norte')
      expect(volcado).not.toContain('operador@cliente.com')
    })

    it('con un string vacío o de solo espacios deja primerCaracter vacío', () => {
      const { metadatos } = recibirNoLista('  \n')

      expect(metadatos).toMatchObject({ pareceHtml: false, largo: 3, primerCaracter: '' })
      expect(metadatos).not.toHaveProperty('vistaPrevia')
    })

    it('con un objeto loguea solo los nombres de sus claves (máximo 10), sin valores', () => {
      const envoltorio: Record<string, unknown> = { items: [{ id: 'a' }], secreto: 'valor-privado' }
      for (let i = 0; i < 12; i++) envoltorio[`extra${i}`] = i

      const { metadatos, volcado } = recibirNoLista(envoltorio)

      expect(metadatos['tipoRecibido']).toBe('object')
      expect(metadatos['claves']).toEqual(Object.keys(envoltorio).slice(0, 10))
      expect(metadatos).not.toHaveProperty('vistaPrevia')
      expect(volcado).not.toContain('valor-privado')
    })

    it('con null o undefined loguea el tipo, sin claves ni datos de texto', () => {
      const nulo = recibirNoLista(null).metadatos
      const indefinido = recibirNoLista(undefined).metadatos

      expect(nulo['tipoRecibido']).toBe('object')
      expect(indefinido['tipoRecibido']).toBe('undefined')
      for (const metadatos of [nulo, indefinido]) {
        expect(metadatos).not.toHaveProperty('claves')
        expect(metadatos).not.toHaveProperty('largo')
        expect(metadatos).not.toHaveProperty('vistaPrevia')
      }
    })
  })
})

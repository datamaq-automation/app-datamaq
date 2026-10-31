import { describe, expect, it } from 'vitest'

import { CLAVES_BLOQUE_CANVAS, TEXTO_ITEM_CANVAS_MAX } from '@/core/schemas/modeloNegocio'
import { crearServicioModeloNegocioMock, normalizarTextoItem } from '@/core/services/modeloNegocio'

describe('core/services/modeloNegocio (adaptador mock)', () => {
  it('arranca con los 9 bloques vacíos, en el orden del canvas', async () => {
    const servicio = crearServicioModeloNegocioMock()
    const modelo = await servicio.obtenerModelo()
    expect(modelo.map((b) => b.clave)).toEqual([...CLAVES_BLOQUE_CANVAS])
    expect(modelo.every((b) => b.items.length === 0)).toBe(true)
  })

  it('agrega un ítem con el texto recortado y lo devuelve en el bloque', async () => {
    const servicio = crearServicioModeloNegocioMock()
    const item = await servicio.agregarItem('canales', '  Venta directa  ')
    expect(item.texto).toBe('Venta directa')
    expect(item.id).toBeTruthy()
    const canales = (await servicio.obtenerModelo()).find((b) => b.clave === 'canales')
    expect(canales?.items).toEqual([item])
  })

  it('rechaza texto vacío o demasiado largo', async () => {
    const servicio = crearServicioModeloNegocioMock()
    await expect(servicio.agregarItem('canales', '   ')).rejects.toThrow()
    await expect(
      servicio.agregarItem('canales', 'x'.repeat(TEXTO_ITEM_CANVAS_MAX + 1)),
    ).rejects.toThrow()
    expect(normalizarTextoItem(' ok ')).toBe('ok')
  })

  it('edita el texto de un ítem existente', async () => {
    const servicio = crearServicioModeloNegocioMock()
    const item = await servicio.agregarItem('propuesta_valor', 'Original')
    const editado = await servicio.editarItem('propuesta_valor', item.id, 'Corregido')
    expect(editado).toEqual({ id: item.id, texto: 'Corregido' })
  })

  it('elimina un ítem', async () => {
    const servicio = crearServicioModeloNegocioMock()
    const item = await servicio.agregarItem('socios_clave', 'Proveedor de sensores')
    await servicio.eliminarItem('socios_clave', item.id)
    const socios = (await servicio.obtenerModelo()).find((b) => b.clave === 'socios_clave')
    expect(socios?.items).toEqual([])
  })

  it('editar o eliminar un ítem inexistente lanza error', async () => {
    const servicio = crearServicioModeloNegocioMock()
    await expect(servicio.editarItem('canales', 'no-existe', 'algo')).rejects.toThrow()
    await expect(servicio.eliminarItem('canales', 'no-existe')).rejects.toThrow()
  })

  it('devuelve copias: mutar el resultado no cambia el estado del servicio', async () => {
    const servicio = crearServicioModeloNegocioMock()
    await servicio.agregarItem('recursos_clave', 'Equipo de telemetría')
    const modelo = await servicio.obtenerModelo()
    modelo[0]!.items.push({ id: 'falso', texto: 'intruso' })
    const recurso = (await servicio.obtenerModelo()).find((b) => b.clave === 'recursos_clave')
    expect(recurso?.items.map((i) => i.texto)).toEqual(['Equipo de telemetría'])
  })

  it('cada instancia es independiente', async () => {
    const a = crearServicioModeloNegocioMock()
    const b = crearServicioModeloNegocioMock()
    await a.agregarItem('canales', 'Solo en A')
    const modeloB = await b.obtenerModelo()
    expect(modeloB.find((x) => x.clave === 'canales')?.items).toEqual([])
  })
})

import { afterEach, describe, expect, it, vi } from 'vitest'

import { httpClient } from '@/core/http/client'
import {
  cambiarEstadoCaso,
  contarSinLeer,
  crearCaso,
  diagnosticar,
  enviarMensaje,
  iniciarConversacion,
  listarCasos,
  marcarLeido,
  obtenerCaso,
  obtenerConversacion,
  obtenerInicio,
  responderConversacion,
} from '@/core/services/asistencia'
import {
  describirNivel,
  etiquetaEstado,
  lugarCaso,
  nombreAutor,
  textoEspera,
  tituloMotivo,
} from '@/features/asistencia/dominio/asistencia'

const diagnostico = { hallazgos: [], sugerencia: 'x', evaluado_en: '2026-12-23T12:00:00Z' }
const resumen = {
  id: 'c/1',
  planta_id: 'p',
  planta_nombre: 'P',
  dispositivo_id: null,
  dispositivo_nombre: null,
  motivo: 'motivo_nuevo',
  estado: 'estado_nuevo',
  creado_en: '2026-12-23T12:00:00Z',
  actualizado_en: '2026-12-23T12:00:00Z',
  creado_por_mi: false,
}
const caso = { ...resumen, descripcion: 'd', diagnostico, creado_por: null }

describe('core/services/asistencia', () => {
  afterEach(() => vi.restoreAllMocks())

  it('usa las rutas del contrato', async () => {
    const post = vi.spyOn(httpClient, 'post')
    const pedido = { planta_id: 'p', motivo: 'otro' as const }
    post.mockResolvedValueOnce({ data: diagnostico })
    await diagnosticar(pedido)
    expect(post).toHaveBeenLastCalledWith('/api/v1/asistencia/diagnosticos', pedido)

    const alta = { ...pedido, descripcion: 'd', clave_envio: 'k' }
    post.mockResolvedValueOnce({ data: caso })
    await crearCaso(alta)
    expect(post).toHaveBeenLastCalledWith('/api/v1/asistencia/casos', alta)

    const get = vi.spyOn(httpClient, 'get').mockResolvedValueOnce({ data: caso })
    await obtenerCaso('c/1')
    expect(get).toHaveBeenLastCalledWith('/api/v1/asistencia/casos/c%2F1')

    const patch = vi.spyOn(httpClient, 'patch').mockResolvedValueOnce({ data: caso })
    await cambiarEstadoCaso('c/1', 'resuelto')
    expect(patch).toHaveBeenCalledWith('/api/v1/asistencia/casos/c%2F1', { estado: 'resuelto' })
  })

  it('lista con el tope y, si se pide, por estado; un motivo o estado nuevo no se descarta', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue({ data: [resumen] })
    expect(await listarCasos()).toHaveLength(1)
    expect(get).toHaveBeenLastCalledWith('/api/v1/asistencia/casos', { params: { limite: 50 } })
    await listarCasos('abierto')
    expect(get).toHaveBeenLastCalledWith('/api/v1/asistencia/casos', {
      params: { limite: 50, estado: 'abierto' },
    })
  })

  it('un backend sin conversación deja el caso sin mensajes y sin campo', async () => {
    vi.spyOn(httpClient, 'get').mockResolvedValueOnce({ data: caso })
    expect(await obtenerCaso('c/1')).toMatchObject({
      mensajes: [],
      puede_escribir: false,
      respuestas_sin_leer: 0,
    })
  })

  it('envía un mensaje y marca hasta cuál se leyó', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue({ data: caso })
    await enviarMensaje('c/1', { texto: 't', clave_envio: 'k' })
    expect(post).toHaveBeenLastCalledWith('/api/v1/asistencia/casos/c%2F1/mensajes', {
      texto: 't',
      clave_envio: 'k',
    })
    await marcarLeido('c/1', 'm1')
    expect(post).toHaveBeenLastCalledWith('/api/v1/asistencia/casos/c%2F1/leido', {
      hasta_mensaje_id: 'm1',
    })
  })
})

describe('asistencia: conversación con el asistente', () => {
  const charla = {
    id: 'v/1',
    atiende: 'asistente',
    mensajes: [
      {
        id: 'm1',
        autor: 'asistente',
        texto: 'Hola',
        creado_en: '2026-12-23T12:00:00Z',
        opciones: [],
      },
    ],
    puede_escribir: true,
    caso_id: null,
  }

  it('inicia, lee y responde en sus rutas', async () => {
    const post = vi.spyOn(httpClient, 'post').mockResolvedValue({ data: charla })
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue({ data: charla })
    const pedido = { valor: 'op-1', clave_envio: 'k' }
    expect((await iniciarConversacion(pedido)).mensajes[0]?.entrega).toBe('entregado')
    expect(post).toHaveBeenLastCalledWith('/api/v1/asistencia/conversaciones', pedido)
    await responderConversacion('v/1', pedido)
    expect(post).toHaveBeenLastCalledWith(
      '/api/v1/asistencia/conversaciones/v%2F1/mensajes',
      pedido,
    )
    await obtenerConversacion('v/1')
    expect(get).toHaveBeenLastCalledWith('/api/v1/asistencia/conversaciones/v%2F1')
  })

  it('el inicio apagado puede venir sin textos; sin-leer devuelve la cantidad', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue({ data: { disponible: false } })
    expect(await obtenerInicio()).toEqual({
      disponible: false,
      texto: '',
      opciones: [],
      conversacion: null,
    })
    get.mockResolvedValue({ data: { casos: 2 } })
    expect(await contarSinLeer()).toBe(2)
    expect(get).toHaveBeenLastCalledWith('/api/v1/asistencia/sin-leer')
  })
})

describe('asistencia/dominio', () => {
  it('cada nivel se lee sin depender del color, y uno desconocido no rompe', () => {
    expect(
      ['ok', 'atencion', 'problema', 'sin_dato', 'informativo', 'nuevo'].map(
        (n) => describirNivel(n).etiqueta,
      ),
    ).toEqual(['Bien', 'Atención', 'Problema', 'Sin dato', 'Dato', 'Dato'])
    expect(describirNivel('informativo').clase).toBe('text-dm-text-muted')
    expect(tituloMotivo('motivo_nuevo')).toBe('Otro')
    expect(etiquetaEstado('en_curso')).toBe('En curso')
    expect(etiquetaEstado('estado_nuevo')).toBe('estado_nuevo')
  })

  it('la espera se dice en minutos, hacia arriba', () => {
    expect(textoEspera(5)).toContain('en 1 minuto.')
    expect(textoEspera(61)).toContain('en 2 minutos.')
    expect(textoEspera(undefined)).toBe('Probá de nuevo más tarde.')
  })

  it('el asistente nunca se confunde con DataMaq, y un caso sin planta se entiende', () => {
    expect(nombreAutor('asistente', false)).toBe('Asistente automático')
    expect(nombreAutor('datamaq', false)).toBe('DataMaq')
    expect(tituloMotivo(null)).toBe('Consulta')
    expect(lugarCaso({ planta_nombre: null, dispositivo_nombre: null })).toBe('Planta sin indicar')
    expect(lugarCaso({ planta_nombre: 'Alfa', dispositivo_nombre: null })).toBe(
      'Alfa · Toda la planta',
    )
  })
})

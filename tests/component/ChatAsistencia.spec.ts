import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/services/asistencia', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/core/services/asistencia')>()),
  contarSinLeer: vi.fn(),
  enviarMensaje: vi.fn(),
  iniciarConversacion: vi.fn(),
  listarCasos: vi.fn(),
  marcarConversacionLeida: vi.fn(),
  marcarLeido: vi.fn(),
  obtenerCaso: vi.fn(),
  obtenerConversacion: vi.fn(),
  obtenerInicio: vi.fn(),
  responderConversacion: vi.fn(),
}))

const enlace = vi.hoisted(() => ({ oyentes: new Set<(m: unknown) => void>() }))
vi.mock('@/core/services/websocket/enlace', () => ({
  ParticipanteEnlace: class {
    oyente = (_: unknown) => {}
    conectar(alMensaje: (m: unknown) => void) {
      this.oyente = alMensaje
      enlace.oyentes.add(alMensaje)
    }
    desconectar() {
      enlace.oyentes.delete(this.oyente)
    }
  },
}))

import { ApiError } from '@/core/http/client'
import * as api from '@/core/services/asistencia'
import { purgarSesion } from '@/core/services/purgaSesion'
import type { Caso, ContextoConversacion, Conversacion, MensajeCaso } from '@/core/types/asistencia'
import PanelAsistencia from '@/features/asistencia/components/PanelAsistencia.vue'
import { AGRUPAR_AVISOS_MS } from '@/features/asistencia/composables/useAvisosAsistencia'
import { useAsistenciaStore } from '@/features/asistencia/stores/asistencia'
import ConversacionView from '@/features/asistencia/views/ConversacionView.vue'

const MOMENTO = '2025-12-14T18:00:00Z'
const OPCIONES = [
  { titulo: 'No llegan datos', valor: 'op-1' },
  { titulo: 'Hablar con una persona', valor: 'op-2' },
]
const mensaje = (id: string, autor: string, extra: Partial<MensajeCaso> = {}): MensajeCaso => ({
  id,
  autor,
  texto: `Texto ${id}`,
  creado_en: MOMENTO,
  entrega: 'entregado',
  opciones: [],
  ...extra,
})
const conversacion = (extra: Partial<Conversacion> = {}): Conversacion => ({
  id: 'v1',
  atiende: 'asistente',
  mensajes: [mensaje('m1', 'yo'), mensaje('m2', 'asistente', { opciones: OPCIONES })],
  puede_escribir: true,
  caso_id: null,
  ...extra,
})
const caso = (extra: Partial<Caso> = {}): Caso => ({
  id: 'c1',
  planta_id: 'a',
  planta_nombre: 'Alfa',
  dispositivo_id: null,
  dispositivo_nombre: null,
  motivo: 'sin_datos',
  estado: 'abierto',
  creado_en: MOMENTO,
  actualizado_en: MOMENTO,
  creado_por_mi: true,
  respuestas_sin_leer: 0,
  descripcion: 'Resumen armado por el asistente',
  origen: 'asistente',
  diagnostico: { hallazgos: [], sugerencia: 'x', evaluado_en: MOMENTO },
  creado_por: null,
  mensajes: [mensaje('m1', 'yo'), mensaje('m2', 'asistente', { opciones: OPCIONES })],
  puede_escribir: true,
  ...extra,
})
const inicio = {
  disponible: true,
  texto: 'Hola, ¿qué te pasa?',
  opciones: OPCIONES,
  conversacion: null as Conversacion | null,
}

const montados: { unmount: () => void }[] = []
beforeEach(() => {
  vi.resetAllMocks()
  Element.prototype.scrollIntoView = vi.fn()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  setActivePinia(createPinia())
  vi.mocked(api.obtenerInicio).mockResolvedValue(inicio)
  vi.mocked(api.contarSinLeer).mockResolvedValue(0)
  vi.mocked(api.listarCasos).mockResolvedValue([])
})
afterEach(() => {
  montados.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
})

async function montar(
  componente: typeof PanelAsistencia | typeof ConversacionView = PanelAsistencia,
  contexto: ContextoConversacion = { planta_id: 'a' },
  extra: Record<string, unknown> = {},
) {
  await useAsistenciaStore().consultarInicio()
  const w = mount(componente, {
    props: { contexto, volverA: '/', pedidos: '/asistencia/pedidos', ...extra },
    global: { stubs: { RouterLink: RouterLinkStub } },
    attachTo: document.body,
  })
  montados.push(w)
  await flushPromises()
  return w
}
async function llegaAviso(conversacion_id = 'v1', caso_id: string | null = null) {
  vi.advanceTimersByTime(AGRUPAR_AVISOS_MS)
  const data = { conversacion_id, caso_id }
  enlace.oyentes.forEach((oyente) =>
    oyente({ topic: 'asistencia/conversacion', data, received_at: MOMENTO }),
  )
  await flushPromises()
}
type Pantalla = Awaited<ReturnType<typeof montar>>
async function tocar(w: Pantalla, prueba: string) {
  await w.get(`[data-test="${prueba}"]`).trigger('click')
  await flushPromises()
}
async function abierto() {
  const w = await montar()
  await tocar(w, 'btn-asistencia')
  return w
}
const mensajes = (w: Pantalla) => w.findAll('[data-test="mensaje"]').map((m) => m.text())
const opciones = (w: Pantalla) => w.findAll('[data-test="opcion"]').map((o) => o.text())
const campo = (w: Pantalla) => w.get('#caso-mensaje').element as HTMLTextAreaElement
async function escribir(w: Pantalla, texto: string) {
  await w.get('#caso-mensaje').setValue(texto)
  await w.get('[data-test="form-mensaje"]').trigger('submit')
  await flushPromises()
}

describe('panel: abrir y cerrar', () => {
  it('no se abre solo; al abrir el foco va al campo y no guarda nada', async () => {
    const w = await montar()
    const boton = w.get('[data-test="btn-asistencia"]')
    expect(w.find('[data-test="panel-asistencia"]').exists()).toBe(false)
    expect(boton.attributes('aria-expanded')).toBe('false')
    await tocar(w, 'btn-asistencia')
    expect(boton.attributes('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(campo(w))
    expect(mensajes(w)).toEqual([expect.stringMatching(/^Asistente automático.*¿qué te pasa\?/)])
    expect(api.iniciarConversacion).not.toHaveBeenCalled()
  })

  it('Escape cierra, devuelve el foco al botón y conserva lo escrito', async () => {
    const w = await abierto()
    await w.get('#caso-mensaje').setValue('A medio escribir')
    await w.get('#caso-mensaje').trigger('keydown', { key: 'Escape' })
    await flushPromises()
    expect(w.find('[data-test="panel-asistencia"]').exists()).toBe(false)
    expect(document.activeElement).toBe(w.get('[data-test="btn-asistencia"]').element)
    await tocar(w, 'btn-asistencia')
    expect(campo(w).value).toBe('A medio escribir')
  })

  it('al cambiar de página sigue abierto, con el hilo y el texto', async () => {
    const w = await abierto()
    vi.mocked(api.iniciarConversacion).mockResolvedValue(conversacion())
    await tocar(w, 'opcion')
    await w.get('#caso-mensaje').setValue('Sigo')
    vi.mocked(api.obtenerConversacion).mockResolvedValue(conversacion())
    w.unmount()
    const otra = await montar()
    expect(mensajes(otra)).toHaveLength(2)
    expect(campo(otra).value).toBe('Sigo')
  })

  it('al cerrar sesión no queda nada, ni lo que vuelve tarde', async () => {
    const w = await abierto()
    await w.get('#caso-mensaje').setValue('Privado')
    let responder = (_: Conversacion) => {}
    vi.mocked(api.iniciarConversacion).mockReturnValue(new Promise((ok) => (responder = ok)))
    await w.get('[data-test="form-mensaje"]').trigger('submit')
    purgarSesion()
    responder(conversacion())
    await flushPromises()
    const { borrador, conversacion: charla, caso: abierta, inicio: saludo } = useAsistenciaStore()
    expect({ borrador, charla, abierta, saludo }).toEqual({
      borrador: '',
      charla: null,
      abierta: null,
      saludo: null,
    })
  })
})

describe('chat con el asistente', () => {
  it('elegir manda el valor con el contexto, una sola vez, y el foco va a la respuesta', async () => {
    vi.mocked(api.iniciarConversacion).mockResolvedValue(conversacion())
    const w = await abierto()
    expect(opciones(w)).toEqual(['No llegan datos', 'Hablar con una persona'])
    void w.get('[data-test="opcion"]').trigger('click')
    void w.get('[data-test="opcion"]').trigger('click')
    await flushPromises()
    expect(vi.mocked(api.iniciarConversacion).mock.calls).toEqual([
      [{ valor: 'op-1', clave_envio: expect.any(String), contexto: { planta_id: 'a' } }],
    ])
    expect((document.activeElement as HTMLElement).dataset['mensaje']).toBe('m2')
    expect(mensajes(w)[1]).toMatch(/^Asistente automático/)
  })

  it('si ya había otra empezada en el teléfono, muestra el hilo entero que vuelve', async () => {
    const previos = [mensaje('a1', 'yo'), mensaje('a2', 'asistente', { opciones: OPCIONES })]
    vi.mocked(api.iniciarConversacion).mockResolvedValue(
      conversacion({ id: 'v0', mensajes: [...previos, ...conversacion().mensajes] }),
    )
    const w = await abierto()
    await escribir(w, 'Hola')
    expect(mensajes(w)).toHaveLength(4)
    expect(opciones(w)).toHaveLength(2)
  })

  it('valen solo las opciones del último mensaje', async () => {
    vi.mocked(api.iniciarConversacion).mockResolvedValue(conversacion())
    vi.mocked(api.responderConversacion).mockResolvedValue(
      conversacion({ mensajes: [...conversacion().mensajes, mensaje('m3', 'asistente')] }),
    )
    const w = await abierto()
    await escribir(w, 'Hola')
    expect(opciones(w)).toHaveLength(2)
    await tocar(w, 'opcion')
    expect(api.responderConversacion).toHaveBeenCalledWith('v1', {
      valor: 'op-1',
      clave_envio: expect.any(String),
    })
    expect(opciones(w)).toEqual([])
  })

  it('si falla, «Reintentar» repite la opción con la misma clave; elegir otra usa otra', async () => {
    vi.mocked(api.iniciarConversacion).mockRejectedValue(new ApiError('x', 500))
    const w = await abierto()
    await tocar(w, 'opcion')
    expect(w.get('[data-test="error-mensaje"]').text()).toBe('No se pudo enviar.')
    expect(opciones(w)).toHaveLength(2)
    await w.get('[data-test="form-mensaje"]').trigger('submit')
    await flushPromises()
    await w.findAll('[data-test="opcion"]')[1]!.trigger('click')
    await flushPromises()
    const pedidos = vi.mocked(api.iniciarConversacion).mock.calls.map(([p]) => p)
    expect(pedidos.map((p) => 'valor' in p && p.valor)).toEqual(['op-1', 'op-1', 'op-2'])
    expect(pedidos[0]!.clave_envio).toBe(pedidos[1]!.clave_envio)
    expect(pedidos[2]!.clave_envio).not.toBe(pedidos[1]!.clave_envio)
  })

  it('al pasar a una persona sigue en el caso: sin opciones ni descripción aparte', async () => {
    vi.mocked(api.iniciarConversacion).mockResolvedValue(
      conversacion({ atiende: 'persona', caso_id: 'c1' }),
    )
    vi.mocked(api.obtenerCaso).mockResolvedValue(caso())
    vi.mocked(api.enviarMensaje).mockResolvedValue(caso())
    const w = await abierto()
    await tocar(w, 'opcion')
    expect(mensajes(w)).toHaveLength(2)
    expect(w.text()).not.toContain('Resumen armado')
    expect(opciones(w)).toEqual([])
    await escribir(w, 'Gracias')
    expect(api.enviarMensaje).toHaveBeenCalledWith('c1', {
      texto: 'Gracias',
      clave_envio: expect.any(String),
    })
  })

  it('si no se puede traer el caso, igual escribe en él', async () => {
    vi.mocked(api.iniciarConversacion).mockResolvedValue(
      conversacion({ atiende: 'persona', caso_id: 'c1' }),
    )
    vi.mocked(api.obtenerCaso).mockRejectedValue(new ApiError('x', 500))
    vi.mocked(api.enviarMensaje).mockResolvedValue(caso())
    const w = await abierto()
    await tocar(w, 'opcion')
    expect(mensajes(w)).toHaveLength(2)
    expect(opciones(w)).toEqual([])
    await escribir(w, 'Gracias')
    expect(api.enviarMensaje).toHaveBeenCalledOnce()
  })

  it('si la conversación ya se cerró, lo dice, conserva el texto y empieza otra', async () => {
    vi.mocked(api.obtenerInicio).mockResolvedValue({ ...inicio, conversacion: conversacion() })
    vi.mocked(api.obtenerConversacion).mockResolvedValueOnce(conversacion())
    const w = await abierto()
    expect(mensajes(w)).toHaveLength(2)
    const cerrada = new ApiError('x', 404, undefined, undefined, 'conversacion_no_encontrada')
    vi.mocked(api.obtenerConversacion).mockRejectedValue(cerrada)
    vi.mocked(api.responderConversacion).mockRejectedValue(cerrada)
    await escribir(w, 'Sigue igual')
    expect(w.get('[data-test="error-mensaje"]').text()).toContain('se había cerrado')
    expect(campo(w).value).toBe('Sigue igual')
    vi.mocked(api.iniciarConversacion).mockResolvedValue(conversacion())
    await escribir(w, 'Sigue igual')
    expect(api.iniciarConversacion).toHaveBeenCalledOnce()
    expect(campo(w).value).toBe('')
  })
})

describe('panel: respuesta de una persona', () => {
  it('cerrado, el botón avisa; al abrir muestra ese caso con la respuesta a la vista', async () => {
    const respondido = caso({ mensajes: [mensaje('m9', 'datamaq')], respuestas_sin_leer: 1 })
    const w = await montar()
    await llegaAviso('v1', 'c1')
    expect(w.get('[data-test="btn-asistencia"]').text()).toBe('Asistencia')
    vi.mocked(api.contarSinLeer).mockResolvedValue(1)
    await llegaAviso('v1', 'c1')
    expect(w.get('[data-test="btn-asistencia"]').text()).toBe('Asistencia · Respuesta nueva')
    expect(w.find('[data-test="panel-asistencia"]').exists()).toBe(false)
    vi.mocked(api.listarCasos).mockResolvedValue([caso({ id: 'c0' }), respondido])
    vi.mocked(api.obtenerCaso).mockResolvedValue(respondido)
    await tocar(w, 'btn-asistencia')
    expect(api.obtenerCaso).toHaveBeenCalledWith('c1')
    expect(mensajes(w)).toEqual([expect.stringMatching(/^DataMaq/)])
    expect(w.get('[data-test="btn-asistencia"]').text()).toBe('Asistencia')
  })

  it('«Otra consulta» deja el caso y vuelve al saludo', async () => {
    vi.mocked(api.listarCasos).mockResolvedValue([caso()])
    vi.mocked(api.obtenerCaso).mockResolvedValue(caso())
    const w = await abierto()
    expect(mensajes(w)).toHaveLength(2)
    await tocar(w, 'otra-consulta')
    expect(mensajes(w)).toEqual([expect.stringContaining('¿qué te pasa?')])
    expect(document.activeElement).toBe(campo(w))
  })

  it.each([
    ['el panel', PanelAsistencia],
    ['la pantalla', ConversacionView],
  ])('«Otra consulta» en %s: lo que vuelve tarde no trae el caso de nuevo', async (_, vista) => {
    vi.mocked(api.listarCasos).mockResolvedValue([caso()])
    vi.mocked(api.obtenerCaso).mockResolvedValueOnce(caso())
    const w = await montar(vista)
    if (vista === PanelAsistencia) await tocar(w, 'btn-asistencia')
    let responder = (_: Caso) => {}
    vi.mocked(api.obtenerCaso).mockReturnValue(new Promise((ok) => (responder = ok)))
    await llegaAviso('v1', 'c1')
    await tocar(w, 'otra-consulta')
    responder(caso())
    await flushPromises()
    expect(mensajes(w)).toEqual([expect.stringContaining('¿qué te pasa?')])
    vi.mocked(api.iniciarConversacion).mockResolvedValue(conversacion())
    await escribir(w, 'Otra cosa')
    expect(api.enviarMensaje).not.toHaveBeenCalled()
  })

  it('no consulta por reloj; si una persona toma la charla, el aviso alcanza para verlo', async () => {
    vi.mocked(api.iniciarConversacion).mockResolvedValue(conversacion())
    const w = await abierto()
    await tocar(w, 'opcion')
    vi.advanceTimersByTime(10 * 60_000)
    await llegaAviso('v2', 'c2')
    expect(api.obtenerConversacion).not.toHaveBeenCalled()
    vi.mocked(api.obtenerConversacion).mockResolvedValue(
      conversacion({
        atiende: 'persona',
        mensajes: [...conversacion().mensajes, mensaje('m3', 'datamaq')],
      }),
    )
    await llegaAviso()
    expect(w.get('[data-test="aviso-respuesta"]').text()).toBe('DataMaq respondió.')
    expect(opciones(w)).toEqual([])
  })
})

describe('una persona atiende antes de que haya caso', () => {
  const conPersona = (extra: Partial<Conversacion> = {}) =>
    conversacion({
      atiende: 'persona',
      mensajes: [...conversacion().mensajes, mensaje('m3', 'datamaq')],
      ...extra,
    })

  it('sin opciones, se actualiza con el aviso y marca leída la respuesta en la conversación', async () => {
    let cruzar = (_: unknown[]) => {}
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(f: (e: unknown[]) => void) {
          cruzar = f
        }
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    )
    vi.mocked(api.obtenerInicio).mockResolvedValue({ ...inicio, conversacion: conPersona() })
    vi.mocked(api.obtenerConversacion).mockResolvedValue(conPersona())
    const w = await abierto()
    vi.unstubAllGlobals()
    expect(opciones(w)).toEqual([])
    cruzar([{ isIntersecting: true, target: w.get('[data-mensaje="m3"]').element }])
    await flushPromises()
    expect(api.marcarConversacionLeida).toHaveBeenCalledWith('v1', 'm3')
    expect(api.marcarLeido).not.toHaveBeenCalled()
    await llegaAviso()
    expect(api.obtenerConversacion).toHaveBeenCalledTimes(2)
  })

  it('si elige una opción tarde, ve lo que contestó la persona y no «Mensaje guardado»', async () => {
    vi.mocked(api.obtenerInicio).mockResolvedValue({ ...inicio, conversacion: conversacion() })
    vi.mocked(api.obtenerConversacion).mockResolvedValue(conversacion())
    vi.mocked(api.responderConversacion).mockResolvedValue(conPersona())
    const w = await abierto()
    await tocar(w, 'opcion')
    expect(mensajes(w)).toHaveLength(3)
    expect((document.activeElement as HTMLElement).dataset['mensaje']).toBe('m3')
    expect(opciones(w)).toEqual([])
    expect(w.text()).not.toContain('Mensaje guardado.')
  })

  it('409 conversacion_cerrada: conserva el hilo y el texto, y ofrece empezar otra', async () => {
    vi.mocked(api.obtenerInicio).mockResolvedValue({ ...inicio, conversacion: conPersona() })
    vi.mocked(api.obtenerConversacion).mockResolvedValueOnce(conPersona())
    const w = await abierto()
    vi.mocked(api.obtenerConversacion).mockResolvedValue(conPersona({ puede_escribir: false }))
    vi.mocked(api.responderConversacion).mockRejectedValue(
      new ApiError('x', 409, undefined, undefined, 'conversacion_cerrada'),
    )
    campo(w).focus()
    await escribir(w, 'Sigue igual')
    expect(mensajes(w)).toHaveLength(3)
    expect(w.get('[data-test="conversacion-cerrada"]').text()).toContain('no se perdió')
    expect(document.activeElement?.textContent).toContain('Esta conversación se cerró.')
    await tocar(w, 'empezar-otra')
    expect(mensajes(w)).toEqual([expect.stringContaining('¿qué te pasa?')])
    expect(campo(w).value).toBe('Sigue igual')
    expect(document.activeElement).toBe(campo(w))
  })
})

describe('pantalla: el mismo chat', () => {
  it('abre el caso con respuesta, dice quién atiende y deja empezar otra consulta', async () => {
    vi.mocked(api.listarCasos).mockResolvedValue([caso({ respuestas_sin_leer: 1 })])
    vi.mocked(api.obtenerCaso).mockResolvedValue(caso())
    const w = await montar(ConversacionView)
    expect(mensajes(w)).toHaveLength(2)
    expect(w.get('[data-test="quien-atiende"]').text()).toBe('Una persona de DataMaq')
    await tocar(w, 'otra-consulta')
    expect(w.get('[data-test="quien-atiende"]').text()).toBe('Asistente automático')
    expect(document.activeElement).toBe(campo(w))
    expect(mensajes(w)).toEqual([expect.stringContaining('¿qué te pasa?')])
  })

  it('desde un equipo retoma la conversación sin terminar y no abre casos', async () => {
    vi.mocked(api.obtenerInicio).mockResolvedValue({ ...inicio, conversacion: conversacion() })
    vi.mocked(api.obtenerConversacion).mockResolvedValue(conversacion())
    const w = await montar(ConversacionView, { dispositivo_id: 'd1' })
    expect(mensajes(w)).toHaveLength(2)
    await tocar(w, 'seguir-anterior')
    expect(opciones(w)).toHaveLength(2)
    expect(api.listarCasos).not.toHaveBeenCalled()
  })
})

describe('desde una alarma', () => {
  const MENU = [...OPCIONES, { titulo: 'Tengo una alarma', valor: 'motivo:alarma' }]
  const desdeAlarma = () =>
    montar(
      ConversacionView,
      { dispositivo_id: 'd1' },
      { motivo: 'alarma', nombreEquipo: 'Tablero 1' },
    )
  const aviso = (w: Pantalla) => w.get('[data-test="consulta-equipo"]').text()

  it('muestra el equipo y pone primera la opción de la alarma, sin mandarla sola', async () => {
    vi.mocked(api.obtenerInicio).mockResolvedValue({ ...inicio, opciones: MENU })
    vi.mocked(api.iniciarConversacion).mockResolvedValue(conversacion())
    const w = await desdeAlarma()
    expect(aviso(w)).toBe('Consulta por Tablero 1')
    expect(opciones(w)).toEqual(['Tengo una alarma', 'No llegan datos', 'Hablar con una persona'])
    expect(api.iniciarConversacion).not.toHaveBeenCalled()
    await tocar(w, 'opcion')
    expect(api.iniciarConversacion).toHaveBeenCalledWith({
      valor: 'motivo:alarma',
      clave_envio: expect.any(String),
      contexto: { dispositivo_id: 'd1' },
    })
    expect(aviso(w)).toBe('Consulta por Tablero 1')
  })

  it('si el asistente no la ofrece, queda el menú normal', async () => {
    expect(opciones(await desdeAlarma())).toEqual(['No llegan datos', 'Hablar con una persona'])
  })

  async function conAbierta() {
    const abierta = { ...inicio, opciones: MENU, conversacion: conversacion() }
    vi.mocked(api.obtenerInicio).mockResolvedValue(abierta)
    vi.mocked(api.obtenerConversacion).mockResolvedValue(conversacion())
    return desdeAlarma()
  }

  it('con una sin terminar hace elegir; la nueva se pide con el primer mensaje, y al reintentar', async () => {
    const w = await conAbierta()
    expect(w.find('#caso-mensaje').exists()).toBe(false)
    expect(w.get('[data-test="consultar-nueva"]').text()).toBe('Consultar por Tablero 1')
    await tocar(w, 'consultar-nueva')
    expect(api.iniciarConversacion).not.toHaveBeenCalled()
    expect(aviso(w)).toBe('Consulta por Tablero 1')
    vi.mocked(api.iniciarConversacion)
      .mockRejectedValueOnce(new ApiError('x', 500))
      .mockResolvedValue(conversacion({ id: 'v2' }))
    await tocar(w, 'opcion')
    await w.get('[data-test="form-mensaje"]').trigger('submit')
    await flushPromises()
    const [[primero], [segundo]] = vi.mocked(api.iniciarConversacion).mock.calls as [
      [unknown],
      [unknown],
    ]
    expect(primero).toEqual({
      valor: 'motivo:alarma',
      clave_envio: expect.any(String),
      contexto: { dispositivo_id: 'd1' },
      nueva: true,
    })
    expect(segundo).toEqual(primero)
    expect(useAsistenciaStore().nueva).toBe(false)
  })

  it('«Seguir la anterior» deja escribir en esa', async () => {
    vi.mocked(api.responderConversacion).mockResolvedValue(conversacion())
    const w = await conAbierta()
    await tocar(w, 'seguir-anterior')
    expect(document.activeElement).toBe(campo(w))
    await escribir(w, 'Sigo')
    expect(api.responderConversacion).toHaveBeenCalledOnce()
    expect(api.iniciarConversacion).not.toHaveBeenCalled()
  })

  it('si en la anterior ya hay una persona, lo dice, conserva el texto y ofrece seguir ahí', async () => {
    const w = await conAbierta()
    await tocar(w, 'consultar-nueva')
    vi.mocked(api.iniciarConversacion).mockRejectedValue(
      new ApiError('x', 409, undefined, undefined, 'conversacion_con_persona'),
    )
    const conPersona = conversacion({ atiende: 'persona' })
    vi.mocked(api.obtenerInicio).mockResolvedValue({ ...inicio, conversacion: conPersona })
    await escribir(w, 'No anda')
    const pie = w.get('[data-test="elegir-conversacion"]')
    expect(pie.get('[role="alert"]').text()).toMatch(/alguien de DataMaq.*sigue acá/s)
    expect(w.text()).not.toContain('ya había quedado registrado')
    expect(mensajes(w)).toHaveLength(1)
    await tocar(w, 'seguir-anterior')
    expect(mensajes(w)).toHaveLength(2)
    expect(campo(w).value).toBe('No anda')
    vi.mocked(api.responderConversacion).mockResolvedValue(conPersona)
    await escribir(w, 'No anda')
    expect(api.responderConversacion).toHaveBeenCalledOnce()
  })

  it('«Otra consulta» deja de decir que la conversación ya estaba abierta', async () => {
    const pasada = conversacion({ atiende: 'persona', caso_id: 'c1' })
    vi.mocked(api.obtenerInicio).mockResolvedValue({ ...inicio, conversacion: pasada })
    vi.mocked(api.obtenerConversacion).mockResolvedValue(pasada)
    vi.mocked(api.obtenerCaso).mockResolvedValue(caso())
    const w = await desdeAlarma()
    expect(aviso(w)).toContain('Ya tenías')
    await tocar(w, 'otra-consulta')
    expect(aviso(w)).toBe('Consulta por Tablero 1')
  })

  it('con una conversación sin terminar avisa que puede ser por otro equipo', async () => {
    const abierta = { ...inicio, opciones: MENU, conversacion: conversacion() }
    vi.mocked(api.obtenerInicio).mockResolvedValue(abierta)
    vi.mocked(api.obtenerConversacion).mockResolvedValue(conversacion())
    const w = await desdeAlarma()
    expect(aviso(w)).toContain('puede ser por otro equipo, no por Tablero 1')
    expect(opciones(w)).not.toContain('Tengo una alarma')
  })
})

describe('inicio del asistente', () => {
  it('con 404 o apagado no hay chat y no se vuelve a preguntar', async () => {
    const store = useAsistenciaStore()
    vi.mocked(api.obtenerInicio).mockRejectedValue(new ApiError('x', 404))
    await store.consultarInicio()
    await store.consultarInicio()
    expect(store.inicio).toBeNull()
    expect(api.obtenerInicio).toHaveBeenCalledOnce()
    store.$reset()
    vi.mocked(api.obtenerInicio).mockResolvedValue({ ...inicio, disponible: false })
    await store.consultarInicio()
    await store.consultarInicio()
    expect(store.inicio).toBeNull()
    expect(api.obtenerInicio).toHaveBeenCalledTimes(2)
  })
})

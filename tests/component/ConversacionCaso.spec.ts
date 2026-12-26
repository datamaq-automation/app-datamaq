import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/services/asistencia', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/core/services/asistencia')>()),
  obtenerCaso: vi.fn(),
  enviarMensaje: vi.fn(),
  marcarLeido: vi.fn(),
}))

const enlace = vi.hoisted(() => ({
  avisar: (_: unknown) => {},
  estado: (_: string) => {},
}))
vi.mock('@/core/services/websocket/enlace', () => ({
  ParticipanteEnlace: class {
    conectar(alMensaje: (m: unknown) => void, alEstado: (e: string) => void) {
      enlace.avisar = alMensaje
      enlace.estado = alEstado
    }
    desconectar() {}
  },
}))

import { ApiError } from '@/core/http/client'
import * as api from '@/core/services/asistencia'
import type { Caso, MensajeCaso } from '@/core/types/asistencia'
import { AGRUPAR_AVISOS_MS } from '@/features/asistencia/composables/useAvisosAsistencia'
import CasoView from '@/features/asistencia/views/CasoView.vue'

const MOMENTO = '2025-12-14T18:00:00Z'
const mensaje = (id: string, autor: string, extra: Partial<MensajeCaso> = {}): MensajeCaso => ({
  id,
  autor,
  texto: `Texto ${id}`,
  creado_en: MOMENTO,
  entrega: 'entregado',
  opciones: [],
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
  descripcion: 'No veo datos',
  origen: 'formulario',
  diagnostico: { hallazgos: [], sugerencia: 'No abras el tablero.', evaluado_en: MOMENTO },
  creado_por: null,
  mensajes: [],
  puede_escribir: true,
  ...extra,
})

let avisarEnPantalla: (id: string) => void
const montados: { unmount: () => void }[] = []
beforeEach(() => {
  vi.resetAllMocks()
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(alCruzar: (e: unknown[]) => void) {
        avisarEnPantalla = (id) =>
          alCruzar([
            { isIntersecting: true, target: document.querySelector(`[data-mensaje="${id}"]`) },
          ])
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
})
afterEach(() => {
  montados.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function abrir(inicial: Caso, esSuperadmin = false) {
  vi.mocked(api.obtenerCaso).mockResolvedValue(inicial)
  const w = mount(CasoView, {
    props: { id: 'c1', esSuperadmin },
    global: { stubs: { RouterLink: RouterLinkStub } },
    attachTo: document.body,
  })
  montados.push(w)
  await flushPromises()
  return w
}
type Pantalla = Awaited<ReturnType<typeof abrir>>
const mensajes = (w: Pantalla) => w.findAll('[data-test="mensaje"]').map((m) => m.text())
const campo = (w: Pantalla) => w.get('#caso-mensaje').element as HTMLTextAreaElement
async function enviar(w: Pantalla, texto = 'Hola') {
  await w.get('#caso-mensaje').setValue(texto)
  await w.get('[data-test="form-mensaje"]').trigger('submit')
  await flushPromises()
}
const aviso = (caso_id = 'c1', topic = 'asistencia/conversacion') =>
  enlace.avisar({ topic, data: { conversacion_id: 'v1', caso_id }, received_at: MOMENTO })
/** El servidor avisa, ya lejos del aviso anterior. */
async function llegaAviso() {
  vi.advanceTimersByTime(AGRUPAR_AVISOS_MS)
  aviso()
  await flushPromises()
}
const claves = () => vi.mocked(api.enviarMensaje).mock.calls.map(([, p]) => p.clave_envio)

describe('conversación: quién escribió', () => {
  const hilo = [mensaje('m1', 'datamaq'), mensaje('m2', 'yo'), mensaje('m3', 'otra_persona')]

  it('la descripción va primero y cada mensaje empieza con el autor en palabras', async () => {
    const w = await abrir(caso({ mensajes: hilo }))
    expect(w.findAll('[data-test="mensaje"] strong').map((m) => m.text())).toEqual([
      'Vos',
      'DataMaq',
      'Vos',
      'Otra persona de tu planta',
    ])
    expect(mensajes(w)[0]).toContain('No veo datos')
  })

  it('el texto no se interpreta como HTML', async () => {
    const w = await abrir(caso({ mensajes: [mensaje('m1', 'datamaq', { texto: '<b>a</b>' })] }))
    expect(mensajes(w)[1]).toContain('<b>a</b>')
  })

  it('DataMaq lee el hilo sin campo: contesta desde Chatwoot', async () => {
    const w = await abrir(caso({ mensajes: hilo, puede_escribir: false }), true)
    expect(mensajes(w)[0]).toMatch(/^Cliente/)
    expect(w.text()).toContain('Se contesta desde Chatwoot.')
    expect(w.find('#caso-mensaje').exists()).toBe(false)
  })

  it('un mensaje pendiente dice que todavía no le llegó a DataMaq', async () => {
    const w = await abrir(caso({ mensajes: [mensaje('m1', 'yo', { entrega: 'pendiente' })] }))
    expect(mensajes(w)[1]).toContain('Todavía no le llegó a DataMaq')
  })

  it('la revisión se pliega solo si ya hay respuestas', async () => {
    expect((await abrir(caso())).find('[data-test="revision-plegada"]').exists()).toBe(false)
    const w = await abrir(caso({ mensajes: hilo }))
    expect(w.get('[data-test="revision-plegada"]').text()).toContain('No abras el tablero.')
  })
})

describe('conversación: canal apagado', () => {
  it('sin mensajes se ve como antes y no consulta', async () => {
    const w = await abrir(caso({ puede_escribir: false }))
    expect(w.find('[data-test="conversacion"]').exists()).toBe(false)
    expect(w.text()).toContain('Qué pasa')
    await llegaAviso()
    expect(api.obtenerCaso).toHaveBeenCalledOnce()
  })

  it('con mensajes se leen, sin campo y con WhatsApp', async () => {
    const w = await abrir(caso({ puede_escribir: false, mensajes: [mensaje('m1', 'datamaq')] }))
    expect(mensajes(w)).toHaveLength(2)
    expect(w.find('#caso-mensaje').exists()).toBe(false)
    expect(w.find('[data-test="asistencia-whatsapp"]').exists()).toBe(true)
  })

  it('si se apaga mientras escribe, no pierde el texto', async () => {
    const w = await abrir(caso())
    await w.get('#caso-mensaje').setValue('A medio escribir')
    vi.mocked(api.obtenerCaso).mockResolvedValue(caso({ puede_escribir: false }))
    await llegaAviso()
    vi.mocked(api.enviarMensaje).mockRejectedValue(
      new ApiError('x', 409, undefined, undefined, 'canal_apagado'),
    )
    await enviar(w, 'A medio escribir')
    expect(campo(w).value).toBe('A medio escribir')
    expect(w.get('[data-test="error-mensaje"]').text()).toContain('mandarlo por WhatsApp')
  })
})

describe('conversación: enviar', () => {
  it('en blanco no envía; un doble toque envía una vez, y el caso resuelto se reabre', async () => {
    const w = await abrir(caso({ estado: 'resuelto' }))
    expect(w.text()).toContain('Si escribís, se vuelve a abrir.')
    await enviar(w, '   ')
    expect(api.enviarMensaje).not.toHaveBeenCalled()

    vi.mocked(api.enviarMensaje).mockResolvedValue(caso({ mensajes: [mensaje('m1', 'yo')] }))
    await w.get('#caso-mensaje').setValue(' Sigue igual ')
    void w.get('[data-test="form-mensaje"]').trigger('submit')
    void w.get('[data-test="form-mensaje"]').trigger('submit')
    await flushPromises()
    expect(api.enviarMensaje).toHaveBeenCalledOnce()
    expect(api.enviarMensaje).toHaveBeenCalledWith('c1', {
      texto: 'Sigue igual',
      clave_envio: expect.stringMatching(/^[0-9a-f-]{36}$/),
    })
    expect(campo(w).value).toBe('')
    expect(mensajes(w)).toHaveLength(2)
    expect(w.get('[data-test="estado-caso"]').text()).toBe('Abierto')
    expect(w.text()).not.toContain('Este caso está resuelto')
    expect(w.text()).toContain('Te respondemos dentro de un día hábil.')
    await enviar(w, 'Otra cosa')
    expect(w.text()).not.toContain('día hábil')
  })

  it('si falla conserva el texto y reintenta con la misma clave; el siguiente usa otra', async () => {
    vi.mocked(api.enviarMensaje)
      .mockRejectedValueOnce(new ApiError('Sin conexión.'))
      .mockResolvedValue(caso({ mensajes: [mensaje('m1', 'yo')] }))
    const w = await abrir(caso())
    await enviar(w)
    expect(campo(w).value).toBe('Hola')
    expect(w.get('[data-test="error-mensaje"]').text()).toContain('sigue acá')
    expect(w.get('[data-test="btn-enviar-mensaje"]').text()).toBe('Reintentar')
    await enviar(w)
    await enviar(w, 'Otro')
    expect(claves()[0]).toBe(claves()[1])
    expect(claves()[2]).not.toBe(claves()[1])
  })

  it('409 por clave: trae el mensaje que ya estaba, no borra el texto y usa otra clave', async () => {
    vi.mocked(api.enviarMensaje).mockRejectedValue(new ApiError('x', 409))
    const w = await abrir(caso())
    vi.mocked(api.obtenerCaso).mockResolvedValue(caso({ mensajes: [mensaje('m1', 'yo')] }))
    await enviar(w)
    expect(w.get('[data-test="error-mensaje"]').text()).toContain('ya había quedado registrado')
    expect(mensajes(w)).toHaveLength(2)
    expect(campo(w).value).toBe('Hola')
    await enviar(w)
    expect(new Set(claves()).size).toBe(2)
  })

  it('429: dice cuánto esperar', async () => {
    vi.mocked(api.enviarMensaje).mockRejectedValue(new ApiError('x', 429, 90))
    const w = await abrir(caso())
    await enviar(w)
    expect(w.get('[data-test="error-mensaje"]').text()).toContain('en 2 minutos')
  })

  it('una consulta que salió antes del envío no borra el mensaje recién enviado', async () => {
    const w = await abrir(caso())
    let responder = (_: Caso) => {}
    vi.mocked(api.obtenerCaso).mockReturnValue(new Promise((ok) => (responder = ok)))
    aviso()
    vi.mocked(api.enviarMensaje).mockResolvedValue(caso({ mensajes: [mensaje('m1', 'yo')] }))
    await enviar(w)
    responder(caso())
    await flushPromises()
    expect(mensajes(w)).toHaveLength(2)
  })
})

describe('conversación: respuesta nueva', () => {
  const conRespuesta = caso({ mensajes: [mensaje('m1', 'datamaq')], respuestas_sin_leer: 1 })

  it('si se está leyendo el final, aparece sola y se anuncia', async () => {
    const w = await abrir(caso())
    vi.mocked(api.obtenerCaso).mockResolvedValue(conRespuesta)
    await llegaAviso()
    expect(mensajes(w)).toHaveLength(2)
    expect(w.get('[data-test="aviso-respuesta"]').text()).toBe('DataMaq respondió.')
    expect(w.find('[data-test="ver-respuesta"]').exists()).toBe(false)
  })

  it('leyendo más arriba avisa sin mover nada, y «Ver respuesta» lleva a ella', async () => {
    const w = await abrir(caso())
    const lista = w.get('[data-test="lista-mensajes"]')
    Object.defineProperty(lista.element, 'scrollHeight', { value: 900 })
    await lista.trigger('scroll')
    await w.get('#caso-mensaje').setValue('A medio escribir')
    campo(w).focus()
    const region = w.get('[data-test="aviso-respuesta"]')
    expect(region.attributes('role')).toBe('status')
    vi.mocked(api.obtenerCaso).mockResolvedValue(conRespuesta)
    await llegaAviso()
    expect(region.text()).toBe('DataMaq respondió.')
    expect(lista.element.scrollTop).toBe(0)
    expect(document.activeElement).toBe(campo(w))
    expect(campo(w).value).toBe('A medio escribir')

    await w.get('[data-test="ver-respuesta"]').trigger('click')
    await flushPromises()
    expect(mensajes(w)[1]).toContain('Texto m1')
    expect((document.activeElement as HTMLElement).dataset['mensaje']).toBe('m1')
    expect(region.text()).toBe('')
  })

  it('no consulta por reloj, ni por avisos de otro caso o de otra cosa', async () => {
    await abrir(caso())
    vi.advanceTimersByTime(10 * 60_000)
    aviso('c2')
    aviso('c1', 'm/wifi/AABB/inst')
    await flushPromises()
    expect(api.obtenerCaso).toHaveBeenCalledOnce()
  })

  it('varios avisos seguidos hacen un pedido al principio y otro al final', async () => {
    await abrir(caso())
    for (let i = 0; i < 10; i++) aviso()
    await flushPromises()
    expect(api.obtenerCaso).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(AGRUPAR_AVISOS_MS * 5)
    await flushPromises()
    expect(api.obtenerCaso).toHaveBeenCalledTimes(3)
  })

  it('un aviso con un pedido lento en camino no se pierde', async () => {
    const w = await abrir(caso())
    let responder = (_: Caso) => {}
    vi.mocked(api.obtenerCaso).mockReturnValueOnce(new Promise((ok) => (responder = ok)))
    await llegaAviso()
    vi.mocked(api.obtenerCaso).mockResolvedValue(conRespuesta)
    await llegaAviso()
    responder(caso())
    await flushPromises()
    expect(w.get('[data-test="aviso-respuesta"]').text()).toBe('DataMaq respondió.')
  })

  it('busca una vez al recuperar el enlace, y no al abrirlo por primera vez', async () => {
    await abrir(caso())
    enlace.estado('conectando')
    enlace.estado('conectado')
    expect(api.obtenerCaso).toHaveBeenCalledOnce()
    enlace.estado('desconectado')
    enlace.estado('conectado')
    expect(api.obtenerCaso).toHaveBeenCalledTimes(2)
  })

  it('con la pestaña oculta no busca; al volver, sí', async () => {
    await abrir(caso())
    const visible = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    await llegaAviso()
    expect(api.obtenerCaso).toHaveBeenCalledOnce()
    visible.mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(api.obtenerCaso).toHaveBeenCalledTimes(2)
  })

  it('un mensaje que DataMaq eliminó desaparece, y no se anuncia como respuesta', async () => {
    const w = await abrir(conRespuesta)
    vi.mocked(api.obtenerCaso).mockResolvedValue(caso())
    await llegaAviso()
    expect(mensajes(w)).toHaveLength(1)
    expect(w.get('[data-test="aviso-respuesta"]').text()).toBe('')
  })

  it('si no puede traer lo nuevo, lo dice, conserva lo que se ve y deja reintentar', async () => {
    const w = await abrir(conRespuesta)
    vi.mocked(api.obtenerCaso).mockRejectedValueOnce(new ApiError('x', 500))
    await llegaAviso()
    expect(mensajes(w)).toHaveLength(2)
    await w.get('[data-test="sin-novedades"] button').trigger('click')
    await flushPromises()
    expect(w.find('[data-test="sin-novedades"]').exists()).toBe(false)
  })

  it('se marca leída al entrar en pantalla, una sola vez; si falla, se reintenta', async () => {
    vi.mocked(api.marcarLeido).mockRejectedValueOnce(new Error('x')).mockResolvedValue()
    await abrir(conRespuesta)
    expect(api.marcarLeido).not.toHaveBeenCalled()
    for (let i = 0; i < 3; i++) {
      avisarEnPantalla('m1')
      await flushPromises()
    }
    expect(vi.mocked(api.marcarLeido).mock.calls).toEqual([
      ['c1', 'm1'],
      ['c1', 'm1'],
    ])
  })
})

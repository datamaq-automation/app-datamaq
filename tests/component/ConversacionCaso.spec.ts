import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/core/services/asistencia', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/core/services/asistencia')>()),
  obtenerCaso: vi.fn(),
  enviarMensaje: vi.fn(),
  marcarLeido: vi.fn(),
}))

import { ApiError } from '@/core/http/client'
import * as api from '@/core/services/asistencia'
import type { Caso, MensajeCaso } from '@/core/types/asistencia'
import { INTERVALO_CONSULTA_MS } from '@/features/asistencia/composables/useConsultaPeriodica'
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
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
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
async function pasanSegundos30() {
  vi.advanceTimersByTime(INTERVALO_CONSULTA_MS)
  await flushPromises()
}
const claves = () => vi.mocked(api.enviarMensaje).mock.calls.map(([, p]) => p.clave_envio)

describe('conversación: quién escribió', () => {
  const hilo = [mensaje('m1', 'datamaq'), mensaje('m2', 'yo'), mensaje('m3', 'otra_persona')]

  it('la descripción va primero y cada mensaje empieza con el autor en palabras', async () => {
    const w = await abrir(caso({ mensajes: hilo }))
    expect(mensajes(w).map((t) => t.split(/\s+·/)[0])).toEqual([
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
    await pasanSegundos30()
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
    await pasanSegundos30()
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
    vi.advanceTimersByTime(INTERVALO_CONSULTA_MS)
    vi.mocked(api.enviarMensaje).mockResolvedValue(caso({ mensajes: [mensaje('m1', 'yo')] }))
    await enviar(w)
    responder(caso())
    await flushPromises()
    expect(mensajes(w)).toHaveLength(2)
  })
})

describe('conversación: respuesta nueva', () => {
  const conRespuesta = caso({ mensajes: [mensaje('m1', 'datamaq')], respuestas_sin_leer: 1 })

  it('avisa sin mover el foco ni el texto, y «Ver respuesta» lleva a ella', async () => {
    const w = await abrir(caso())
    await w.get('#caso-mensaje').setValue('A medio escribir')
    campo(w).focus()
    const region = w.get('[data-test="aviso-respuesta"]')
    expect(region.attributes('role')).toBe('status')
    vi.mocked(api.obtenerCaso).mockResolvedValue(conRespuesta)
    await pasanSegundos30()
    expect(region.text()).toBe('DataMaq respondió.')
    expect(mensajes(w)).toHaveLength(1)
    expect(document.activeElement).toBe(campo(w))
    expect(campo(w).value).toBe('A medio escribir')

    await w.get('[data-test="ver-respuesta"]').trigger('click')
    await flushPromises()
    expect(mensajes(w)[1]).toContain('Texto m1')
    expect((document.activeElement as HTMLElement).dataset['mensaje']).toBe('m1')
    expect(region.text()).toBe('')
  })

  it('con la pestaña oculta no consulta; al volver, sí', async () => {
    await abrir(caso())
    const visible = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    await pasanSegundos30()
    expect(api.obtenerCaso).toHaveBeenCalledOnce()
    visible.mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    expect(api.obtenerCaso).toHaveBeenCalledTimes(2)
  })

  it('avisa recién a la segunda falla seguida, y conserva lo que se ve', async () => {
    const w = await abrir(conRespuesta)
    vi.mocked(api.obtenerCaso).mockRejectedValue(new ApiError('x', 500))
    await pasanSegundos30()
    expect(w.find('[data-test="sin-novedades"]').exists()).toBe(false)
    await pasanSegundos30()
    expect(w.find('[data-test="sin-novedades"]').exists()).toBe(true)
    expect(mensajes(w)).toHaveLength(2)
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

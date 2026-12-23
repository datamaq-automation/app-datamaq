import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { push, ruta } = vi.hoisted(() => ({
  push: vi.fn(),
  ruta: { query: {} as Record<string, string>, fullPath: '/asistencia' },
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ push }), useRoute: () => ruta }))
vi.mock('@/core/services/telemetry', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/core/services/telemetry')>()),
  listarDispositivos: vi.fn(),
  listarPlantas: vi.fn(),
}))
vi.mock('@/core/services/asistencia', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/core/services/asistencia')>()),
  diagnosticar: vi.fn(),
  crearCaso: vi.fn(),
  listarCasos: vi.fn(),
  obtenerCaso: vi.fn(),
  cambiarEstadoCaso: vi.fn(),
  obtenerInicio: vi.fn(),
}))

import AsistenciaPage from '@/app/views/AsistenciaPage.vue'
import { ApiError } from '@/core/http/client'
import * as api from '@/core/services/asistencia'
import { listarDispositivos, listarPlantas } from '@/core/services/telemetry'
import CasoView from '@/features/asistencia/views/CasoView.vue'
import { useAuthStore } from '@/features/auth/stores/authStore'
import type { RolUsuario } from '@/core/types/auth'
import { dispositivoValido, plantaValida } from '../fixtures'

const hallazgo = {
  codigo: 'x',
  nivel: 'problema',
  texto: 'Sin señal.',
  dispositivo_id: 'd1',
  dispositivo_nombre: 'Tablero 1',
  medido_en: '2025-12-14T17:25:00Z',
}
const diagnostico = {
  hallazgos: [hallazgo],
  sugerencia: 'Revisá la alimentación.',
  evaluado_en: '2025-12-14T18:00:00Z',
}
const caso = {
  id: 'c1',
  planta_id: 'a',
  planta_nombre: 'Alfa',
  dispositivo_id: null,
  dispositivo_nombre: null,
  motivo: 'sin_datos',
  estado: 'abierto',
  creado_en: '2025-12-14T18:00:00Z',
  actualizado_en: '2025-12-14T18:00:00Z',
  creado_por_mi: true,
  descripcion: 'No veo datos',
  origen: 'formulario',
  diagnostico,
  creado_por: null as string | null,
  respuestas_sin_leer: 0,
  mensajes: [],
  puede_escribir: false,
}
const planta = (id: string) => ({ ...plantaValida, id, slug: id, nombre: `Planta ${id}` })
const equipo = (id: string, planta_id: string, esta_activo = true) => ({
  ...dispositivoValido,
  id,
  planta_id,
  nombre: `Equipo ${id}`,
  esta_activo,
})
const global = { stubs: { RouterLink: RouterLinkStub } }

async function abrir(query: Record<string, string> = {}, rol: RolUsuario = 'operador') {
  ruta.query = query
  useAuthStore().restaurarSesion({ usuario: 'u', rol })
  const w = mount(AsistenciaPage, { global, attachTo: document.body })
  await flushPromises()
  return w
}
type Pantalla = Awaited<ReturnType<typeof abrir>>
const valor = (w: Pantalla, id: string) => (w.get(`#${id}`).element as HTMLSelectElement).value
async function revisar(w: Pantalla) {
  await w.get('[data-test="form-diagnostico"]').trigger('submit')
  await flushPromises()
}
async function pedir(w: Pantalla, texto = 'No veo datos') {
  await w.get('textarea').setValue(texto)
  await w.get('[data-test="form-caso"]').trigger('submit')
  await flushPromises()
}

beforeEach(() => {
  setActivePinia(createPinia())
  vi.resetAllMocks()
  document.body.innerHTML = ''
  vi.mocked(listarPlantas).mockResolvedValue([planta('a'), planta('b')])
  vi.mocked(listarDispositivos).mockResolvedValue([
    equipo('d1', 'a'),
    equipo('d2', 'b'),
    equipo('d3', 'b', false),
  ])
  vi.mocked(api.diagnosticar).mockResolvedValue(diagnostico)
  vi.mocked(api.listarCasos).mockResolvedValue([])
  vi.mocked(api.crearCaso).mockResolvedValue(caso)
})

describe('Asistencia técnica: contexto', () => {
  it('desde una alarma o un equipo llega con motivo, planta y equipo elegidos', async () => {
    const w = await abrir({ motivo: 'alarma', dispositivo: 'd2' })
    expect(valor(w, 'asistencia-planta')).toBe('b')
    expect(valor(w, 'asistencia-equipo')).toBe('d2')
    await revisar(w)
    expect(api.diagnosticar).toHaveBeenCalledWith({
      planta_id: 'b',
      motivo: 'alarma',
      dispositivo_id: 'd2',
    })
  })

  it('desde el menú usa la planta abierta y revisa toda la planta', async () => {
    const w = await abrir({ planta: 'a', motivo: 'inventado' })
    expect(w.find('input[type="radio"]:checked').exists()).toBe(false)
    await w.get('input[value="sin_datos"]').setValue()
    await revisar(w)
    expect(api.diagnosticar).toHaveBeenCalledWith({ planta_id: 'a', motivo: 'sin_datos' })
  })

  it('con una sola planta no la pregunta, y con varias no elige por la persona', async () => {
    const w = await abrir({ motivo: 'otro' })
    expect(valor(w, 'asistencia-planta')).toBe('')
    await revisar(w)
    expect(api.diagnosticar).not.toHaveBeenCalled()

    setActivePinia(createPinia())
    vi.mocked(listarPlantas).mockResolvedValue([planta('a')])
    const una = await abrir({ motivo: 'otro' })
    expect(una.find('#asistencia-planta').exists()).toBe(false)
    await revisar(una)
    expect(api.diagnosticar).toHaveBeenCalledWith({ planta_id: 'a', motivo: 'otro' })
  })

  it('al cambiar de planta ofrece sus equipos, aclara el inactivo y descarta lo revisado', async () => {
    const w = await abrir({ motivo: 'sin_datos', dispositivo: 'd1' })
    await revisar(w)
    expect(w.find('[data-test="resultado"]').exists()).toBe(true)
    await w.get('#asistencia-planta').setValue('b')
    expect(w.find('[data-test="resultado"]').exists()).toBe(false)
    expect(valor(w, 'asistencia-equipo')).toBe('')
    expect(w.get('#asistencia-equipo').text()).toContain('Equipo d3 (equipo inactivo)')
    expect(w.get('#asistencia-equipo').text()).not.toContain('Equipo d1')
  })
})

describe('Asistencia técnica: revisión', () => {
  it('muestra el nivel con palabras, el equipo, la hora del dato y la sugerencia', async () => {
    const w = await abrir({ motivo: 'sin_datos', dispositivo: 'd1' })
    await revisar(w)
    const texto = w.get('[data-test="resultado"]').text()
    expect(texto).toMatch(/Problema\s*Sin señal\.\s*Tablero 1 · Hora del dato: 14\/12\/2025 14:25/)
    expect(texto).toContain('Revisá la alimentación.')
    expect(document.activeElement?.textContent).toContain('Qué encontramos')
  })

  it('si la revisión falla, igual se puede pedir asistencia y WhatsApp queda a la vista', async () => {
    vi.mocked(api.diagnosticar).mockRejectedValue(new ApiError('Ocurrió un error', 500))
    const w = await abrir({ motivo: 'sin_datos', dispositivo: 'd1' })
    await revisar(w)
    expect(w.get('[data-test="resultado"]').text()).toContain('No pudimos revisar')
    expect(w.find('[data-test="asistencia-whatsapp"]').exists()).toBe(true)
    await pedir(w)
    expect(api.crearCaso).toHaveBeenCalledOnce()
  })
})

describe('Asistencia técnica: pedido', () => {
  const listo = async () => {
    const w = await abrir({ motivo: 'sin_datos', dispositivo: 'd1' })
    await revisar(w)
    return w
  }
  const claves = () => vi.mocked(api.crearCaso).mock.calls.map(([p]) => p.clave_envio)

  it('crea el caso y lleva a él; en blanco no envía', async () => {
    const w = await listo()
    await pedir(w, '   ')
    expect(api.crearCaso).not.toHaveBeenCalled()
    await pedir(w, '  No veo datos ')
    expect(api.crearCaso).toHaveBeenCalledWith({
      planta_id: 'a',
      motivo: 'sin_datos',
      dispositivo_id: 'd1',
      descripcion: 'No veo datos',
      clave_envio: expect.stringMatching(/^[0-9a-f-]{36}$/),
    })
    expect(push).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'asistencia-caso', params: { id: 'c1' } }),
    )
  })

  it('un doble toque envía una sola vez', async () => {
    const w = await listo()
    await w.get('textarea').setValue('x')
    void w.get('[data-test="form-caso"]').trigger('submit')
    void w.get('[data-test="form-caso"]').trigger('submit')
    await flushPromises()
    expect(api.crearCaso).toHaveBeenCalledOnce()
  })

  it('al reintentar conserva el texto y la clave, para no duplicar el caso', async () => {
    vi.mocked(api.crearCaso).mockRejectedValueOnce(new ApiError('Sin conexión.'))
    const w = await listo()
    await pedir(w)
    expect(w.get('[data-test="error-envio"]').text()).toContain('sigue acá')
    expect((w.get('textarea').element as HTMLTextAreaElement).value).toBe('No veo datos')
    await pedir(w, 'No veo datos desde ayer')
    expect(new Set(claves()).size).toBe(1)
  })

  it('409: avisa que el anterior quedó registrado, actualiza la lista y usa otra clave', async () => {
    vi.mocked(api.crearCaso).mockRejectedValueOnce(new ApiError('x', 409))
    const w = await listo()
    await pedir(w)
    expect(w.get('[data-test="error-envio"]').text()).toContain('ya había quedado registrado')
    expect(api.listarCasos).toHaveBeenCalledTimes(2)
    await pedir(w)
    expect(new Set(claves()).size).toBe(2)
  })

  it('429: dice cuánto esperar y ofrece WhatsApp', async () => {
    vi.mocked(api.crearCaso).mockRejectedValueOnce(new ApiError('x', 429, 1230))
    const w = await listo()
    await pedir(w)
    expect(w.get('[data-test="error-envio"]').text()).toContain('en 21 minutos')
    expect(w.find('[data-test="asistencia-whatsapp"]').exists()).toBe(true)
  })
})

describe('Asistencia técnica: casos', () => {
  it('lista los casos con su estado; solo DataMaq filtra', async () => {
    vi.mocked(api.listarCasos).mockResolvedValue([caso])
    const w = await abrir()
    expect(w.get('[data-test="fila-caso"]').text()).toMatch(
      /Sin datos\s*Abierto.*Alfa · Toda la planta ·\s*14\/12\/2025 15:00 · Lo pediste vos/,
    )
    expect(w.find('[data-test="filtro-estado"]').exists()).toBe(false)

    const admin = await abrir({}, 'superadmin')
    await admin.get('[data-test="filtro-estado"]').setValue('en_curso')
    expect(api.listarCasos).toHaveBeenLastCalledWith('en_curso')
  })

  it('la lista dice en palabras cuál tiene una respuesta nueva', async () => {
    vi.mocked(api.listarCasos).mockResolvedValue([
      { ...caso, respuestas_sin_leer: 2 },
      { ...caso, id: 'c2' },
    ])
    const filas = (await abrir()).findAll('[data-test="fila-caso"]')
    expect(filas.map((f) => f.text().includes('Respuesta nueva'))).toEqual([true, false])
  })

  it('si la lista falla lo dice, no que no hay casos', async () => {
    vi.mocked(api.listarCasos).mockRejectedValue(new Error('x'))
    const w = await abrir()
    expect(w.get('[data-test="lista-casos"]').text()).toContain('No pudimos cargar los casos.')
    expect(w.get('[data-test="lista-casos"]').text()).not.toContain('No hay casos')
    expect(w.find('[data-test="asistencia-whatsapp"]').exists()).toBe(true)
  })

  const abrirCaso = async (esSuperadmin: boolean) => {
    const w = mount(CasoView, { props: { id: 'c1', esSuperadmin }, global })
    await flushPromises()
    return w
  }

  it('el cliente ve el estado y lo que se encontró, sin el correo ni los botones de estado', async () => {
    vi.mocked(api.obtenerCaso).mockResolvedValue({ ...caso, creado_por: 'otro@ejemplo.test' })
    const w = await abrirCaso(false)
    expect(w.get('[data-test="estado-caso"]').text()).toBe('Abierto')
    expect(w.text()).toContain('No veo datos')
    expect(w.text()).toContain('Sin señal.')
    expect(w.get('[data-test="autor-caso"]').text()).toBe('Vos')
    expect(w.text()).not.toContain('@')
    expect(w.find('[data-test="cambiar-estado"]').exists()).toBe(false)
  })

  it('DataMaq ve quién lo pidió, y puede reabrir un caso resuelto', async () => {
    vi.mocked(api.obtenerCaso).mockResolvedValue({
      ...caso,
      estado: 'resuelto',
      creado_por: 'cliente@ejemplo.test',
    })
    vi.mocked(api.cambiarEstadoCaso).mockResolvedValue(caso)
    const w = await abrirCaso(true)
    expect(w.get('[data-test="autor-caso"]').text()).toBe('cliente@ejemplo.test')
    const reabrir = w.findAll('button').find((b) => b.text() === 'Reabrir')
    await reabrir!.trigger('click')
    await flushPromises()
    expect(api.cambiarEstadoCaso).toHaveBeenCalledWith('c1', 'abierto')
    expect(w.get('[data-test="estado-caso"]').text()).toBe('Abierto')
  })

  it('un cambio de estado fallido se avisa y el caso queda como estaba', async () => {
    vi.mocked(api.obtenerCaso).mockResolvedValue(caso)
    vi.mocked(api.cambiarEstadoCaso).mockRejectedValue(new ApiError('No tenés permiso.', 403))
    const w = await abrirCaso(true)
    await w.get('[data-test="cambiar-estado"] button').trigger('click')
    await flushPromises()
    expect(w.get('[role="alert"]').text()).toBe('No tenés permiso.')
    expect(w.get('[data-test="estado-caso"]').text()).toBe('Abierto')
  })

  it.each([
    [404, 'no tenés acceso a su planta', false],
    [500, 'Falló', true],
  ])('caso con error %i: lo explica y ofrece WhatsApp', async (status, texto, reintenta) => {
    vi.mocked(api.obtenerCaso).mockRejectedValue(new ApiError('Falló', status))
    const w = await abrirCaso(false)
    expect(w.get('[role="alert"]').text()).toContain(texto)
    expect(w.find('[data-test="asistencia-whatsapp"]').exists()).toBe(true)
    expect(w.findAll('button').some((b) => b.text() === 'Reintentar')).toBe(reintenta)
  })
})

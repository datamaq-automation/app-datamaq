import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import AprendizajePage from '@/app/views/AprendizajePage.vue'
import { obtenerNodosUnifilar, obtenerResumenNodo } from '@/core/services/telemetry'

const { plantaIdMock } = vi.hoisted(() => ({ plantaIdMock: { valor: 'upp-gaarin' } }))

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('vue-router')>()),
  useRoute: () => ({ params: { plantaId: plantaIdMock.valor } }),
}))

vi.mock('@/core/services/telemetry', () => ({
  obtenerNodosUnifilar: vi.fn(),
  obtenerResumenNodo: vi.fn(),
}))

// Stub mínimo del store: la página solo necesita el catálogo y la resolución de slug.
vi.mock('@/features/telemetria/stores/dispositivos', () => ({
  useDispositivosStore: () => ({
    plantas: [{ id: 'uuid-1' }],
    plantaPorSlugOId: () => null,
    cargarPlantas: vi.fn(),
  }),
}))

const nodoAcometida = {
  id: 'node-acometida',
  parent_id: null,
  nombre: 'Acometida',
  tipo: 'acometida' as const,
  device_id: null,
  es_virtual: false,
  orden: 1,
}

function montar() {
  return mount(AprendizajePage, { global: { stubs: { RouterLink: RouterLinkStub } } })
}

describe('app/views/AprendizajePage.vue', () => {
  beforeEach(() => {
    vi.mocked(obtenerNodosUnifilar).mockReset()
    vi.mocked(obtenerResumenNodo).mockReset()
    plantaIdMock.valor = 'upp-gaarin'
  })

  it('renderiza los 6 módulos C1–C6', async () => {
    vi.mocked(obtenerNodosUnifilar).mockResolvedValue({
      planta_id: 'uuid-1',
      nombre_planta: 'UPP',
      nodos: [],
    })
    const wrapper = montar()
    await flushPromises()
    for (const id of ['C1', 'C2', 'C3', 'C4', 'C5', 'C6']) {
      expect(wrapper.find(`[data-test="modulo-${id}"]`).exists()).toBe(true)
    }
  })

  it('con acometida que tiene contratada, C2 enlaza a dashboard-nodo con el nodo', async () => {
    vi.mocked(obtenerNodosUnifilar).mockResolvedValue({
      planta_id: 'uuid-1',
      nombre_planta: 'UPP',
      nodos: [nodoAcometida],
    })
    vi.mocked(obtenerResumenNodo).mockResolvedValue({
      potencia_contratada_punta_kw: 500,
    } as never)
    const wrapper = montar()
    await flushPromises()

    const c2 = wrapper.findAllComponents(RouterLinkStub).filter((l) => {
      const to = l.props('to') as { name: string }
      return to.name === 'dashboard-nodo'
    })
    expect(c2).toHaveLength(2) // C2 y C3 (demanda por franja)
    expect(c2[0]?.props('to')).toEqual({
      name: 'dashboard-nodo',
      params: { plantaId: 'upp-gaarin', nodoId: 'node-acometida' },
    })
    expect(wrapper.find('[data-test="aviso-sin-contratada"]').exists()).toBe(false)
  })

  it('sin acometida con contratada, C2 cae al dashboard con el aviso y no promete la tarjeta', async () => {
    vi.mocked(obtenerNodosUnifilar).mockResolvedValue({
      planta_id: 'uuid-1',
      nombre_planta: 'Hogar',
      nodos: [],
    })
    const wrapper = montar()
    await flushPromises()

    const destinos = wrapper
      .findAllComponents(RouterLinkStub)
      .map((l) => l.props('to') as { name: string })
    expect(destinos.some((to) => to.name === 'dashboard-nodo')).toBe(false)

    const c2 = wrapper.find('[data-test="modulo-C2"]')
    expect(c2.find('[data-test="aviso-sin-contratada"]').text()).toMatch(/potencia contratada/i)
    const destinosC2 = c2
      .findAllComponents(RouterLinkStub)
      .map((l: { props: (clave: 'to') => unknown }) => (l.props('to') as { name: string }).name)
    expect(destinosC2).toContain('planta')
  })

  it('enlaza las pantallas por nombre de ruta con la planta de la URL', async () => {
    vi.mocked(obtenerNodosUnifilar).mockResolvedValue({
      planta_id: 'uuid-1',
      nombre_planta: 'UPP',
      nodos: [],
    })
    const wrapper = montar()
    await flushPromises()
    const enlaces = wrapper.findAllComponents(RouterLinkStub)
    for (const enlace of enlaces) {
      expect(enlace.props('to')).toMatchObject({ params: { plantaId: 'upp-gaarin' } })
    }
    expect(wrapper.find('[data-test="enlace-C5"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="enlace-C6"]').exists()).toBe(true)
  })

  it('C5 explica que no hay pantalla de reactiva, sin enlace (D6)', async () => {
    vi.mocked(obtenerNodosUnifilar).mockResolvedValue({
      planta_id: 'uuid-1',
      nombre_planta: 'UPP',
      nodos: [],
    })
    const wrapper = montar()
    await flushPromises()
    const c5 = wrapper.find('[data-test="modulo-C5"]')
    expect(c5.find('[data-test="nota-sin-pantalla"]').text()).toMatch(/reactiva/i)
    expect(c5.findComponent(RouterLinkStub).exists()).toBe(false)
  })
})

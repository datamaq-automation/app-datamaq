import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia, type Pinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/core/http/client'
import { obtenerAreasPlanta, obtenerNodosUnifilar } from '@/core/services/telemetry'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useUnifilarStore } from '@/features/unifilar/stores/unifilar'
import UnifilarView from '@/features/unifilar/views/UnifilarView.vue'
import { dispositivoValido } from '../fixtures'
import { DELAY_AVISO_REDIRECCION_MS } from '@/shared/composables/useAvisoRedireccion'

const { queryMock, rutaMock, replaceMock } = vi.hoisted(() => ({
  queryMock: {} as Record<string, string | string[]>,
  rutaMock: { params: { plantaId: 'p1' } as Record<string, string> },
  replaceMock: vi.fn(),
}))

vi.mock('vue-router', async () => {
  const { reactive } = await import('vue')
  const params = reactive(rutaMock.params)
  rutaMock.params = params
  return {
    useRoute: () => ({ params, query: queryMock }),
    useRouter: () => ({ replace: replaceMock }),
  }
})

vi.mock('@/core/services/telemetry', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/core/services/telemetry')>()),
  obtenerAreasPlanta: vi.fn(),
  obtenerNodosUnifilar: vi
    .fn()
    .mockResolvedValue({ planta_id: 'planta-1', nombre_planta: 'Planta 1', nodos: [] }),
}))

const obtenerAreasMock = vi.mocked(obtenerAreasPlanta)

describe('features/telemetria/views/UnifilarView', () => {
  let pinia: Pinia

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    obtenerAreasMock.mockReset()
    obtenerAreasMock.mockResolvedValue({ planta_id: 'planta-1', superficie_total_m2: 0, areas: [] })
    for (const clave of Object.keys(queryMock)) delete queryMock[clave]
    rutaMock.params.plantaId = 'p1'
    vi.mocked(obtenerNodosUnifilar).mockClear()
    replaceMock.mockReset()
  })

  it('renderiza la cabecera y toolbar de modos; sin topología configurada muestra el estado vacío', () => {
    const wrapper = mount(UnifilarView, { props: { plantaId: 'p1' }, global: { plugins: [pinia] } })
    expect(wrapper.find('[data-test="vista-unifilar"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Diagrama Unifilar Eléctrico')
    expect(wrapper.text()).toContain('IEC 60617 / 61439')
    expect(wrapper.find('[data-test="unifilar-toolbar"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="svg-unifilar-canvas"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="unifilar-sin-topologia"]').exists()).toBe(true)
  })

  it('con topología configurada renderiza el lienzo vectorial SVG', () => {
    useUnifilarStore().topologiaConfigurada = true
    const wrapper = mount(UnifilarView, { props: { plantaId: 'p1' }, global: { plugins: [pinia] } })
    expect(wrapper.find('[data-test="svg-unifilar-canvas"]').exists()).toBe(true)
    expect(wrapper.find('[data-test="unifilar-sin-topologia"]').exists()).toBe(false)
  })

  it('muestra el dispositivo activo cuando está seleccionado en el store', () => {
    const dispStore = useDispositivosStore()
    dispStore.catalogo = [dispositivoValido]
    dispStore.seleccionadoId = dispositivoValido.id

    const wrapper = mount(UnifilarView, { props: { plantaId: 'p1' }, global: { plugins: [pinia] } })
    expect(wrapper.text()).toContain(dispositivoValido.nombre)
  })

  it('permite cambiar modos de visualización desde la toolbar', async () => {
    const unifilarStore = useUnifilarStore()
    unifilarStore.topologiaConfigurada = true
    const wrapper = mount(UnifilarView, { props: { plantaId: 'p1' }, global: { plugins: [pinia] } })

    const btnCalidad = wrapper.find('[data-test="btn-modo-calidad"]')
    expect(btnCalidad.exists()).toBe(true)
    await btnCalidad.trigger('click')
    expect(unifilarStore.modoVisualizacion).toBe('calidad')

    const btnEsquematico = wrapper.find('[data-test="btn-modo-esquematico"]')
    expect(btnEsquematico.exists()).toBe(true)
    await btnEsquematico.trigger('click')
    expect(unifilarStore.modoVisualizacion).toBe('esquematico')
  })

  it('activa controles de zoom y centrado desde la toolbar', async () => {
    useUnifilarStore().topologiaConfigurada = true
    const wrapper = mount(UnifilarView, { props: { plantaId: 'p1' }, global: { plugins: [pinia] } })

    await wrapper.find('[data-test="btn-zoom-in"]').trigger('click')
    await wrapper.find('[data-test="btn-zoom-out"]').trigger('click')
    await wrapper.find('[data-test="btn-reset-view"]').trigger('click')
  })

  it('despliega el drawer lateral al seleccionar un nodo y permite cerrarlo', async () => {
    vi.mocked(obtenerNodosUnifilar).mockResolvedValue({
      planta_id: 'planta-1',
      nombre_planta: 'Planta 1',
      nodos: [
        {
          id: 'trafo',
          parent_id: null,
          nombre: 'Transformador Principal TR-01',
          tipo: 'transformador',
          nivel_tension: 'BT',
          device_id: null,
          es_virtual: true,
          es_pasante: false,
          orden: 1,
        },
      ],
    })
    const wrapper = mount(UnifilarView, { props: { plantaId: 'p1' }, global: { plugins: [pinia] } })
    await flushPromises()

    expect(wrapper.find('[data-test="unifilar-detalle-drawer"]').exists()).toBe(false)

    const unifilarStore = useUnifilarStore()
    await unifilarStore.seleccionarNodo('trafo')
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[data-test="unifilar-detalle-drawer"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Transformador Principal TR-01')

    const btnCerrar = wrapper.find('[data-test="btn-cerrar-drawer"]')
    expect(btnCerrar.exists()).toBe(true)
    await btnCerrar.trigger('click')
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[data-test="unifilar-detalle-drawer"]').exists()).toBe(false)
  })

  it('en modo layout muestra el panel espacial en vez del canvas SVG', async () => {
    const wrapper = mount(UnifilarView, { props: { plantaId: 'p1' }, global: { plugins: [pinia] } })
    const unifilarStore = useUnifilarStore()

    await wrapper.find('[data-test="btn-modo-layout"]').trigger('click')
    expect(unifilarStore.modoVisualizacion).toBe('layout')
    await flushPromises()

    expect(wrapper.find('[data-test="svg-unifilar-canvas"]').exists()).toBe(false)
    expect(wrapper.find('[data-test="panel-layout-espacial"]').exists()).toBe(true)
  })

  it('carga la topología de la planta (ya resuelta por UnifilarPage) y la recarga si cambia (T10)', async () => {
    const wrapper = mount(UnifilarView, {
      props: { plantaId: 'p1' },
      global: { plugins: [pinia] },
    })
    await flushPromises()
    expect(obtenerNodosUnifilar).toHaveBeenLastCalledWith('p1')

    await wrapper.setProps({ plantaId: 'p2' })
    await flushPromises()
    expect(obtenerNodosUnifilar).toHaveBeenLastCalledWith('p2')
  })

  it('si la planta de la ruta no está permitida, avisa y tras el delay reemplaza por la entrada del Unifilar (CU-6)', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.mocked(obtenerNodosUnifilar).mockRejectedValueOnce(new ApiError('planta_no_encontrada', 404))

    mount(UnifilarView, { props: { plantaId: 'p1' }, global: { plugins: [pinia] } })
    await flushPromises()

    expect(replaceMock).not.toHaveBeenCalled()

    await vi.advanceTimersByTimeAsync(DELAY_AVISO_REDIRECCION_MS)

    expect(replaceMock).toHaveBeenCalledWith({ name: 'unifilar-entrada', query: {} })
    vi.useRealTimers()
  })
})

import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import CargasPage from '@/app/views/CargasPage.vue'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import { useCargasStore } from '@/features/analisis-cargas/stores/cargas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useJerarquiaDispositivosStore } from '@/features/telemetria/stores/jerarquiaDispositivos'
import { dispositivoValido } from '../fixtures'

const nodosCargas: NodoUnifilar[] = [
  {
    id: 'node-1',
    parent_id: null,
    nombre: 'Alimentador 1',
    tipo: 'seccional',
    device_id: null,
    es_virtual: false,
    orden: 1,
  },
  {
    id: 'node-2',
    parent_id: null,
    nombre: 'Alimentador 2',
    tipo: 'seccional',
    device_id: null,
    es_virtual: false,
    orden: 2,
  },
]

const { queryMock, paramsMock, replaceMock, pushMock } = vi.hoisted(() => ({
  queryMock: {} as Record<string, string | string[]>,
  paramsMock: {} as Record<string, string>,
  replaceMock: vi.fn(),
  pushMock: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ name: 'cargas-planta-analisis', params: paramsMock, query: queryMock }),
  useRouter: () => ({ replace: replaceMock, push: pushMock }),
}))

describe('app/views/CargasPage.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    for (const clave of Object.keys(queryMock)) delete queryMock[clave]
    for (const clave of Object.keys(paramsMock)) delete paramsMock[clave]
    paramsMock.plantaId = 'p1'
    replaceMock.mockReset()
    pushMock.mockReset()
    // El catálogo que siembra cada test ya es el de la planta de la ruta: no se pide a la red.
    useDispositivosStore().plantaCatalogo = 'p1'
    vi.spyOn(useJerarquiaDispositivosStore(), 'cargarJerarquia').mockResolvedValue()
  })

  it('orquesta la carga inicial del catálogo y la selección del dispositivo sin selector plano duplicado', async () => {
    const dispositivosStore = useDispositivosStore()
    const cargasStore = useCargasStore()

    dispositivosStore.catalogo = [dispositivoValido]
    dispositivosStore.seleccionadoId = 'dev-1'

    const spyCargarTodo = vi.spyOn(cargasStore, 'cargarTodo').mockResolvedValue()

    const wrapper = mount(CargasPage)

    expect(wrapper.find('#selector-dispositivo').exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'SelectorJerarquicoDispositivo' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'CargasView' }).exists()).toBe(true)
    expect(spyCargarTodo).toHaveBeenCalledWith('dev-1')
  })

  it('reacciona al cambio de dispositivo seleccionado', async () => {
    const dispositivosStore = useDispositivosStore()
    const cargasStore = useCargasStore()

    dispositivosStore.catalogo = [
      dispositivoValido,
      { ...dispositivoValido, id: 'dev-2', nombre: 'Medidor 2' },
    ]
    dispositivosStore.seleccionadoId = 'dev-1'

    const spyCargarTodo = vi.spyOn(cargasStore, 'cargarTodo').mockResolvedValue()

    mount(CargasPage)

    dispositivosStore.seleccionadoId = 'dev-2'
    await vi.waitFor(() => {
      expect(spyCargarTodo).toHaveBeenCalledWith('dev-2')
    })
  })

  it('si la ruta trae un medidor válido, selecciona ese equipo (T9)', async () => {
    const dispositivosStore = useDispositivosStore()
    const cargasStore = useCargasStore()

    dispositivosStore.catalogo = [
      dispositivoValido,
      { ...dispositivoValido, id: 'dev-2', nombre: 'Medidor 2' },
    ]
    paramsMock.dispositivoId = 'dev-2'

    vi.spyOn(cargasStore, 'cargarTodo').mockResolvedValue()

    mount(CargasPage)
    await vi.waitFor(() => {
      expect(dispositivosStore.seleccionadoId).toBe('dev-2')
    })
  })

  it('no renderiza los chips de total agregado: /cargas no atiende "seleccionar-nodo"', async () => {
    const dispositivosStore = useDispositivosStore()
    const jerarquiaStore = useJerarquiaDispositivosStore()

    dispositivosStore.catalogo = [
      { ...dispositivoValido, id: 'dev-1', area_id: 'area-1', nodo_unifilar_id: 'node-1' },
      {
        ...dispositivoValido,
        id: 'dev-2',
        nombre: 'Medidor 2',
        area_id: 'area-1',
        nodo_unifilar_id: 'node-2',
      },
    ]
    jerarquiaStore.nodos = nodosCargas
    // El selector por default abre en modo "gráfico" (mini-unifilar); este test ejercita el
    // árbol de texto, así que fuerza el modo vía la URL simulada.
    queryMock.visualizacion = 'texto'

    const wrapper = mount(CargasPage)

    // El árbol sí está operativo (los dos nodos raíz se pintan): la ausencia del chip no es un
    // efecto del estado de carga, sino de que /cargas no declara `permite-node-agregado`.
    expect(wrapper.findAll('[data-test="nombre-nodo-arbol"]')).toHaveLength(2)
    expect(wrapper.find('[data-test="btn-arbol-nodo-total"]').exists()).toBe(false)
  })

  it('sin medidor en la ruta reemplaza la URL con el default de la planta, sin escribir query (T9)', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.catalogo = [dispositivoValido]
    dispositivosStore.seleccionadoId = 'dev-1'
    vi.spyOn(useCargasStore(), 'cargarTodo').mockResolvedValue()

    mount(CargasPage)

    expect(replaceMock).toHaveBeenCalledWith({
      name: 'cargas-dispositivo-analisis',
      params: { plantaId: 'p1', dispositivoId: 'dev-1' },
      query: {},
    })
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('pide catálogo y jerarquía de la planta de la ruta si el catálogo cargado es de otra (T9)', async () => {
    const dispositivosStore = useDispositivosStore()
    dispositivosStore.plantaCatalogo = null
    const spyCatalogo = vi.spyOn(dispositivosStore, 'cargarCatalogo').mockResolvedValue()

    mount(CargasPage)

    await vi.waitFor(() => expect(spyCatalogo).toHaveBeenCalledWith('p1'))
    expect(useJerarquiaDispositivosStore().cargarJerarquia).toHaveBeenCalledWith('p1')
  })

  it('si la planta de la ruta no está permitida, reemplaza por la entrada de Cargas (CU-6)', async () => {
    vi.spyOn(useCargasStore(), 'cargarTodo').mockResolvedValue()
    mount(CargasPage)

    useJerarquiaDispositivosStore().plantaNoPermitida = true

    await vi.waitFor(
      () => expect(replaceMock).toHaveBeenCalledWith({ name: 'cargas-entrada-legacy', query: {} }),
      { timeout: 3000 },
    )
  })
})

import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import CargasPage from '@/app/views/CargasPage.vue'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import { useCargasStore } from '@/features/cargas/stores/cargas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useJerarquiaDispositivosStore } from '@/features/telemetria/stores/jerarquiaDispositivos'
import { dispositivoValido } from '../fixtures'

const nodosCargas: NodoUnifilar[] = [
  {
    id: 'nodo-1',
    parent_id: null,
    nombre: 'Alimentador 1',
    tipo: 'seccional',
    device_id: null,
    es_virtual: false,
    orden: 1,
  },
  {
    id: 'nodo-2',
    parent_id: null,
    nombre: 'Alimentador 2',
    tipo: 'seccional',
    device_id: null,
    es_virtual: false,
    orden: 2,
  },
]

const { queryMock, replaceMock } = vi.hoisted(() => ({
  queryMock: {} as Record<string, string | string[]>,
  replaceMock: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: queryMock }),
  useRouter: () => ({ replace: replaceMock }),
}))

describe('app/views/CargasPage.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    for (const clave of Object.keys(queryMock)) delete queryMock[clave]
    replaceMock.mockReset()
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

  it('si la URL trae ?dispositivo= válido, selecciona ese equipo', async () => {
    const dispositivosStore = useDispositivosStore()
    const cargasStore = useCargasStore()

    dispositivosStore.catalogo = [
      dispositivoValido,
      { ...dispositivoValido, id: 'dev-2', nombre: 'Medidor 2' },
    ]
    queryMock.dispositivo = 'dev-2'

    vi.spyOn(cargasStore, 'cargarTodo').mockResolvedValue()

    mount(CargasPage)
    await vi.waitFor(() => {
      expect(dispositivosStore.seleccionadoId).toBe('dev-2')
    })
  })

  it('no renderiza los chips de total agregado: /cargas no atiende "seleccionar-nodo"', async () => {
    const dispositivosStore = useDispositivosStore()
    const jerarquiaStore = useJerarquiaDispositivosStore()

    // `cargarJerarquia` pegaría contra la red y dejaría la tarjeta en estado de carga/error,
    // que es un camino distinto al que este test verifica (H-9: el control muerto).
    vi.spyOn(jerarquiaStore, 'cargarJerarquia').mockResolvedValue()

    dispositivosStore.catalogo = [
      { ...dispositivoValido, id: 'dev-1', area_id: 'area-1', nodo_unifilar_id: 'nodo-1' },
      {
        ...dispositivoValido,
        id: 'dev-2',
        nombre: 'Medidor 2',
        area_id: 'area-1',
        nodo_unifilar_id: 'nodo-2',
      },
    ]
    jerarquiaStore.nodos = nodosCargas
    // El selector por default abre en modo "gráfico" (mini-unifilar); este test ejercita el
    // árbol de texto, así que fuerza el modo vía la URL simulada.
    queryMock.visualizacion = 'texto'

    const wrapper = mount(CargasPage)

    // El árbol sí está operativo (los dos nodos raíz se pintan): la ausencia del chip no es un
    // efecto del estado de carga, sino de que /cargas no declara `permite-nodo-agregado`.
    expect(wrapper.findAll('[data-test="nombre-nodo-arbol"]')).toHaveLength(2)
    expect(wrapper.find('[data-test="btn-arbol-nodo-total"]').exists()).toBe(false)
  })
})

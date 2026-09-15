import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import CargasPage from '@/app/views/CargasPage.vue'
import type { AreaPlanta } from '@/core/types/plantaAreas'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import { useCargasStore } from '@/features/cargas/stores/cargas'
import { useDispositivosStore } from '@/features/telemetria/stores/dispositivos'
import { useJerarquiaDispositivosStore } from '@/features/telemetria/stores/jerarquiaDispositivos'
import { dispositivoValido } from '../fixtures'

const areaCargas: AreaPlanta = {
  area_id: 'area-1',
  nombre: 'Zona Cargas',
  superficie_m2: 80,
  lineas_count: 0,
  dispositivos_activos_count: 2,
  dispositivos_total_count: 2,
  carga_promedio_kw: 5,
  coordenadas_layout: {
    x_porcentaje: 0,
    y_porcentaje: 0,
    ancho_porcentaje: 10,
    alto_porcentaje: 10,
  },
}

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

describe('app/views/CargasPage.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('orquesta la carga inicial del catálogo y la selección del dispositivo', async () => {
    const dispositivosStore = useDispositivosStore()
    const cargasStore = useCargasStore()

    dispositivosStore.catalogo = [dispositivoValido]
    dispositivosStore.seleccionadoId = 'dev-1'

    const spyCargarTodo = vi.spyOn(cargasStore, 'cargarTodo').mockResolvedValue()

    const wrapper = mount(CargasPage)

    expect(wrapper.find('#selector-dispositivo').exists()).toBe(true)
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
    jerarquiaStore.areas = [areaCargas]
    jerarquiaStore.nodos = nodosCargas

    const wrapper = mount(CargasPage)

    // Mobile: el nivel intermedio de alimentadores se abre y NO ofrece el total agregado.
    const botonArea = wrapper.findAll('[data-test="btn-area"]')[0]
    expect(botonArea?.text()).toContain('Zona Cargas')
    await botonArea?.trigger('click')
    expect(wrapper.findAll('[data-test="btn-alimentador"]')).toHaveLength(2)
    expect(wrapper.find('[data-test="btn-drilldown-nodo-total"]').exists()).toBe(false)

    // Desktop: mismo resultado en el árbol.
    const botonArbolArea = wrapper.findAll('[data-test="btn-arbol-area"]')[0]
    await botonArbolArea?.trigger('click')
    expect(wrapper.find('[data-test="btn-arbol-nodo-total"]').exists()).toBe(false)

    // Y el árbol sí está operativo: la ausencia del chip no es un efecto del estado de carga.
    expect(wrapper.findAll('[data-test="btn-alimentador"]')).toHaveLength(2)
  })
})

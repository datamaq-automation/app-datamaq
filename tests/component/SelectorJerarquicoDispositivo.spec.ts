import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { Dispositivo } from '@/core/types/dispositivo'
import type { AreaPlanta } from '@/core/types/plantaAreas'
import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import SelectorJerarquicoDispositivo from '@/features/telemetria/components/SelectorJerarquicoDispositivo.vue'
import { dispositivoValido } from '../fixtures'

const areaComposicion: AreaPlanta = {
  area_id: 'area-composicion',
  nombre: 'Composición',
  superficie_m2: 100,
  lineas_count: 0,
  dispositivos_activos_count: 1,
  dispositivos_total_count: 1,
  carga_promedio_kw: 10,
  coordenadas_layout: {
    x_porcentaje: 0,
    y_porcentaje: 0,
    ancho_porcentaje: 10,
    alto_porcentaje: 10,
  },
}

const areaHorno: AreaPlanta = {
  ...areaComposicion,
  area_id: 'area-horno',
  nombre: 'Horno',
}

const areas: AreaPlanta[] = [areaComposicion, areaHorno]

const nodos: NodoUnifilar[] = [
  {
    id: 'nodo-horno-1',
    parent_id: 'nodo-acometida',
    nombre: 'Alimentador Horno 1',
    tipo: 'seccional',
    device_id: 'dev-horno-1',
    es_virtual: false,
    orden: 1,
  },
  {
    id: 'nodo-horno-2',
    parent_id: 'nodo-acometida',
    nombre: 'Alimentador Horno 2',
    tipo: 'seccional',
    device_id: 'dev-horno-2',
    es_virtual: false,
    orden: 2,
  },
]

const devComposicion: Dispositivo = {
  ...dispositivoValido,
  id: 'dev-composicion-1',
  nombre: 'Medidor Composición',
  area_id: 'area-composicion',
  nodo_unifilar_id: null,
}

const devHorno1: Dispositivo = {
  ...dispositivoValido,
  id: 'dev-horno-1',
  nombre: 'Medidor Horno 1',
  area_id: 'area-horno',
  nodo_unifilar_id: 'nodo-horno-1',
}

const devHorno2: Dispositivo = {
  ...dispositivoValido,
  id: 'dev-horno-2',
  nombre: 'Medidor Horno 2',
  area_id: 'area-horno',
  nodo_unifilar_id: 'nodo-horno-2',
}

const devSinArea: Dispositivo = {
  ...dispositivoValido,
  id: 'dev-sin-area',
  nombre: 'Medidor Sin Área',
  area_id: null,
  nodo_unifilar_id: null,
}

const dispositivos: Dispositivo[] = [devComposicion, devHorno1, devHorno2, devSinArea]

function montar(seleccionadoId: string | null = null, nodoSeleccionadoId: string | null = null) {
  return mount(SelectorJerarquicoDispositivo, {
    props: { dispositivos, seleccionadoId, areas, nodos, nodoSeleccionadoId },
  })
}

describe('features/telemetria/components/SelectorJerarquicoDispositivo', () => {
  it('en mobile arranca listando las áreas, incluyendo "Sin área asignada"', () => {
    const wrapper = montar()
    const botones = wrapper.findAll('[data-test="btn-area"]')
    const textos = botones.map((b) => b.text())
    expect(textos.some((t) => t.includes('Composición'))).toBe(true)
    expect(textos.some((t) => t.includes('Horno'))).toBe(true)
    expect(textos.some((t) => t.includes('Sin área asignada'))).toBe(true)
  })

  it('un área con un solo dispositivo y sin alimentador salta directo a la lista de dispositivos', async () => {
    const wrapper = montar()
    const botonComposicion = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Composición'))
    await botonComposicion?.trigger('click')

    // Composición tiene 1 solo dispositivo sin alimentador -> un único grupo "Sin alimentador
    // asignado" -> se saltea directo a nivel dispositivos.
    expect(wrapper.find('[data-test="btn-alimentador"]').exists()).toBe(false)
    const botonDispositivo = wrapper.find('[data-test="btn-dispositivo"]')
    expect(botonDispositivo.exists()).toBe(true)
    expect(botonDispositivo.text()).toContain('Medidor Composición')
  })

  it('un área con 2 alimentadores distintos muestra el nivel intermedio y permite bajar a dispositivos', async () => {
    const wrapper = montar()
    const botonHorno = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Horno'))
    await botonHorno?.trigger('click')

    const alimentadores = wrapper.findAll('[data-test="btn-alimentador"]')
    expect(alimentadores).toHaveLength(2)
    expect(alimentadores.map((a) => a.text())).toEqual(
      expect.arrayContaining([
        expect.stringContaining('Alimentador Horno 1'),
        expect.stringContaining('Alimentador Horno 2'),
      ]),
    )

    await alimentadores[0]?.trigger('click')
    const dispositivoBtn = wrapper.find('[data-test="btn-dispositivo"]')
    expect(dispositivoBtn.text()).toContain('Medidor Horno 1')
  })

  it('emite "seleccionar" con el id del dispositivo elegido', async () => {
    const wrapper = montar()
    const botonComposicion = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Composición'))
    await botonComposicion?.trigger('click')
    await wrapper.find('[data-test="btn-dispositivo"]').trigger('click')

    expect(wrapper.emitted('seleccionar')?.[0]).toEqual(['dev-composicion-1'])
  })

  it('resalta el dispositivo seleccionado actual en la lista', async () => {
    const wrapper = montar('dev-composicion-1')
    const botonComposicion = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Composición'))
    await botonComposicion?.trigger('click')

    expect(wrapper.find('[data-test="btn-dispositivo"]').classes()).toContain('border-dm-primary')
  })

  it('en desktop el árbol expande un área y emite "seleccionar" al elegir un dispositivo', async () => {
    const wrapper = montar()
    const botonArbolHorno = wrapper
      .findAll('[data-test="btn-arbol-area"]')
      .find((b) => b.text().includes('Horno'))
    await botonArbolHorno?.trigger('click')

    const dispositivosArbol = wrapper.findAll('[data-test="btn-arbol-dispositivo"]')
    expect(dispositivosArbol.length).toBeGreaterThanOrEqual(2)

    await dispositivosArbol[0]?.trigger('click')
    expect(wrapper.emitted('seleccionar')).toBeTruthy()
  })

  it('en desktop el árbol emite "seleccionar-nodo" al elegir "Σ Total" de un alimentador', async () => {
    const wrapper = montar()
    const botonArbolHorno = wrapper
      .findAll('[data-test="btn-arbol-area"]')
      .find((b) => b.text().includes('Horno'))
    await botonArbolHorno?.trigger('click')

    const botonesNodo = wrapper.findAll('[data-test="btn-arbol-nodo-total"]')
    expect(botonesNodo.length).toBe(2)
    await botonesNodo[0]?.trigger('click')

    expect(wrapper.emitted('seleccionar-nodo')?.[0]).toEqual(['nodo-horno-1'])
  })

  it('en mobile el drill-down permite ver el total agregado sin bajar a la lista de dispositivos', async () => {
    const wrapper = montar()
    const botonHorno = wrapper
      .findAll('[data-test="btn-area"]')
      .find((b) => b.text().includes('Horno'))
    await botonHorno?.trigger('click')

    const botonesNodo = wrapper.findAll('[data-test="btn-drilldown-nodo-total"]')
    expect(botonesNodo.length).toBe(2)
    await botonesNodo[0]?.trigger('click')

    expect(wrapper.emitted('seleccionar-nodo')?.[0]).toEqual(['nodo-horno-1'])
    // No navegó al nivel de dispositivos: el drill-down normal sigue intacto.
    expect(wrapper.find('[data-test="btn-dispositivo"]').exists()).toBe(false)
  })

  it('resalta el nodo agregado seleccionado en el árbol desktop', async () => {
    const wrapper = montar(null, 'nodo-horno-1')
    const botonArbolHorno = wrapper
      .findAll('[data-test="btn-arbol-area"]')
      .find((b) => b.text().includes('Horno'))
    await botonArbolHorno?.trigger('click')

    const botonesNodo = wrapper.findAll('[data-test="btn-arbol-nodo-total"]')
    expect(botonesNodo[0]?.classes()).toContain('text-dm-primary')
  })
})

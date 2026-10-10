import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'

import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import PanelCriteriosNomenclatura from '@/shared/ui/nodo/PanelCriteriosNomenclatura.vue'

const nodoCompleto: NodoUnifilar = {
  id: 'node-compresor-1',
  parent_id: 'node-tgbt',
  nombre: 'Compresor 1',
  tipo: 'carga',
  nivel_tension: 'BT',
  device_id: 'dev-compresor-1',
  es_virtual: false,
  es_pasante: false,
  orden: 3,
  tension_nominal_V: 380,
  potencia_nominal_kw: 55,
  uso_significativo: true,
  categoria_uso: 'FUERZA_MOTRIZ',
  fuente_dato: 'Medidor PowerLogic',
  notas_metrologicas: 'Clase 0,5S',
  metadatos_placa: {
    potencia_nominal_kva: 1000,
    relacion_tension_kv: '13.2/0.4',
    grupo_conexion: 'Dyn11',
    vsc_porcentaje: 6,
    icw_ka: 25,
  },
  interruptor_cabecera: { tag: 'Q1', in_a: 1600, icu_ka: 50, estado: 'cerrado' },
}

const nodoSinDatos: NodoUnifilar = {
  id: 'node-virtual',
  parent_id: null,
  nombre: 'Nodo calculado',
  tipo: 'seccional',
  device_id: null,
  es_virtual: true,
  orden: 0,
}

function montar(nodo: NodoUnifilar) {
  return mount(PanelCriteriosNomenclatura, { props: { nodo } })
}

describe('PanelCriteriosNomenclatura.vue', () => {
  it('renderiza el título y los 5 criterios en el orden de la spec', () => {
    const wrapper = montar(nodoCompleto)
    expect(wrapper.text()).toContain('Criterios Técnicos')
    const ids = wrapper.findAll('section').map((s) => s.attributes('data-test'))
    expect(ids).toEqual([
      'criterio-funcion',
      'criterio-electrica',
      'criterio-trazabilidad',
      'criterio-estado',
      'criterio-sector',
    ])
  })

  it('muestra los datos de un nodo completo con unidades y etiquetas en español', () => {
    const texto = montar(nodoCompleto).text()
    expect(texto).toContain('Carga')
    expect(texto).toContain('Compresor 1')
    expect(texto).toContain('380 V')
    expect(texto).toContain('55 kW')
    expect(texto).toContain('1000 kVA')
    expect(texto).toContain('13.2/0.4 kV')
    expect(texto).toContain('Dyn11')
    expect(texto).toContain('6 %')
    expect(texto).toContain('1600 A')
    expect(texto).toContain('50 kA')
    expect(texto).toContain('25 kA')
    expect(texto).toContain('Medido')
    expect(texto).toContain('dev-compresor-1')
    expect(texto).toContain('Medidor PowerLogic')
    expect(texto).toContain('Clase 0,5S')
    expect(texto).toContain('cerrado')
    expect(texto).toContain('Fuerza motriz')
  })

  it('un nodo sin datos opcionales muestra "No especificado" y nunca null/undefined', () => {
    const wrapper = montar(nodoSinDatos)
    const texto = wrapper.text()
    expect(texto).toContain('No especificado')
    expect(texto).not.toContain('null')
    expect(texto).not.toContain('undefined')
    expect(texto).toContain('Virtual (calculado)')
    expect(wrapper.find('[data-test="criterio-sector"]').text()).toContain('No especificado')
    expect(wrapper.find('[data-test="criterio-estado"]').text()).toContain('No especificado')
  })

  it('no hace ninguna petición de red: el nodo llega por prop', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    montar(nodoCompleto)
    expect(fetchSpy).not.toHaveBeenCalled()
    fetchSpy.mockRestore()
  })

  it.each([
    ['FUERZA_MOTRIZ', 'Fuerza motriz'],
    ['CALOR_PROCESO', 'Calor de proceso'],
    ['ILUMINACION', 'Iluminación'],
    ['RESERVA', 'Reserva'],
  ])('traduce categoria_uso %s a "%s"', (codigo, esperado) => {
    const wrapper = montar({ ...nodoSinDatos, categoria_uso: codigo })
    expect(wrapper.find('[data-test="criterio-sector"]').text()).toContain(esperado)
  })

  it('un categoria_uso desconocido no muestra el código crudo', () => {
    const wrapper = montar({ ...nodoSinDatos, categoria_uso: 'CODIGO_NUEVO' })
    const sector = wrapper.find('[data-test="criterio-sector"]').text()
    expect(sector).toContain('No especificado')
    expect(sector).not.toContain('CODIGO_NUEVO')
  })
})

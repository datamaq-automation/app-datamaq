import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import type { NodoUnifilar } from '@/core/types/plantaUnifilar'
import UnifilarResumen from '@/features/telemetria/components/UnifilarResumen.vue'

const nodos: NodoUnifilar[] = [
  {
    id: 'acometida-1',
    parent_id: null,
    nombre: 'Acometida Principal',
    tipo: 'acometida',
    nivel_tension: 'MT',
    device_id: null,
    es_virtual: true,
    orden: 0,
  },
  {
    id: 'trafo-1',
    parent_id: 'acometida-1',
    nombre: 'TR-01',
    tipo: 'transformador',
    nivel_tension: 'MT',
    device_id: null,
    es_virtual: true,
    orden: 1,
  },
  {
    id: 'trafo-2',
    parent_id: 'acometida-1',
    nombre: 'TR-02',
    tipo: 'transformador',
    nivel_tension: 'MT',
    device_id: null,
    es_virtual: true,
    orden: 2,
  },
]

describe('UnifilarResumen', () => {
  it('grafica la acometida y sus transformadores directos', () => {
    const wrapper = mount(UnifilarResumen, { props: { nodos } })

    expect(wrapper.find('[data-test="svg-unifilar-resumen"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Acometida Principal')
    expect(wrapper.text()).toContain('TR-01')
    expect(wrapper.text()).toContain('TR-02')
  })

  it('emite seleccionar-nodo al clickear un transformador', async () => {
    const wrapper = mount(UnifilarResumen, { props: { nodos } })

    const grupos = wrapper.findAll('g')
    await grupos[grupos.length - 1]!.trigger('click')

    expect(wrapper.emitted('seleccionar-nodo')).toBeTruthy()
  })

  it('muestra estado vacío sin nodos', () => {
    const wrapper = mount(UnifilarResumen, { props: { nodos: [] } })

    expect(wrapper.find('[data-test="sin-topologia-unifilar-resumen"]').exists()).toBe(true)
  })

  it('muestra error cuando se pasa la prop error', () => {
    const wrapper = mount(UnifilarResumen, { props: { nodos: [], error: 'Falló la carga' } })

    expect(wrapper.find('[data-test="error-unifilar-resumen"]').text()).toContain('Falló la carga')
  })
})

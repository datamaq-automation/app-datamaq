import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import SelectorMaquina from '@/features/disponibilidad/components/SelectorMaquina.vue'
import { maquinaValida } from '../fixtures'

describe('features/disponibilidad/components/SelectorMaquina', () => {
  it('muestra "Sin máquinas" cuando la lista está vacía', () => {
    const wrapper = mount(SelectorMaquina, {
      props: { maquinas: [], seleccionadoId: null },
    })
    expect(wrapper.text()).toContain('Sin máquinas')
  })

  it('emite seleccionar al cambiar el select', async () => {
    const otra = { ...maquinaValida, id: 'maq-2', nombre: 'Formadora 2' }
    const wrapper = mount(SelectorMaquina, {
      props: { maquinas: [maquinaValida, otra], seleccionadoId: 'maq-1' },
    })

    await wrapper.find('#selector-maquina').setValue('maq-2')

    expect(wrapper.emitted('seleccionar')?.[0]).toEqual(['maq-2'])
  })

  it('oculta el botón de crear cuando puedeEscribir es false', () => {
    const wrapper = mount(SelectorMaquina, {
      props: { maquinas: [maquinaValida], seleccionadoId: 'maq-1', puedeEscribir: false },
    })
    expect(wrapper.find('[data-test="btn-nueva-maquina"]').exists()).toBe(false)
  })

  it('emite crear al hacer clic en "+ Nueva máquina" cuando puedeEscribir es true', async () => {
    const wrapper = mount(SelectorMaquina, {
      props: { maquinas: [maquinaValida], seleccionadoId: 'maq-1', puedeEscribir: true },
    })
    await wrapper.find('[data-test="btn-nueva-maquina"]').trigger('click')
    expect(wrapper.emitted('crear')).toBeTruthy()
  })

  it('muestra el badge "Sin calibrar" y permite calibrar cuando la máquina seleccionada no está calibrada', async () => {
    const sinCalibrar = { ...maquinaValida, esta_calibrada: false }
    const wrapper = mount(SelectorMaquina, {
      props: { maquinas: [sinCalibrar], seleccionadoId: 'maq-1', puedeEscribir: true },
    })

    expect(wrapper.text()).toContain('Sin calibrar')
    await wrapper.find('[data-test="btn-calibrar-maquina"]').trigger('click')
    expect(wrapper.emitted('calibrar')?.[0]).toEqual([sinCalibrar])
  })

  it('no muestra el badge de calibración cuando la máquina ya está calibrada', () => {
    const wrapper = mount(SelectorMaquina, {
      props: { maquinas: [maquinaValida], seleccionadoId: 'maq-1' },
    })
    expect(wrapper.text()).not.toContain('Sin calibrar')
  })
})

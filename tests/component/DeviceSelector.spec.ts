import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import DeviceSelector from '@/features/telemetria/components/DeviceSelector.vue'
import { dispositivoValido } from '../fixtures'

describe('features/telemetria/components/DeviceSelector', () => {
  it('muestra opción vacía sin dispositivos', () => {
    const wrapper = mount(DeviceSelector, {
      props: { dispositivos: [], seleccionadoId: null },
    })
    expect(wrapper.find('option').text()).toBe('Sin dispositivos')
  })

  it('renderiza dispositivos y emite selección', async () => {
    const wrapper = mount(DeviceSelector, {
      props: { dispositivos: [dispositivoValido], seleccionadoId: 'dev-1' },
    })
    const select = wrapper.find('select')
    expect(select.element.value).toBe('dev-1')
    await select.setValue('dev-1')
    expect(wrapper.emitted('seleccionar')).toBeTruthy()
    expect(wrapper.emitted('seleccionar')?.[0]).toEqual(['dev-1'])
  })
})

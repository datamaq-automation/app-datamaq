import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import AlertsPanel from '@/features/telemetria/components/AlertsPanel.vue'
import { alertaValida } from '../fixtures'

describe('features/telemetria/components/AlertsPanel', () => {
  it('muestra estado vacío', () => {
    const wrapper = mount(AlertsPanel, { props: { alertas: [] } })
    expect(wrapper.text()).toContain('Sin alertas')
  })

  it('renderiza alertas abiertas con botón Resolver', async () => {
    const wrapper = mount(AlertsPanel, { props: { alertas: [alertaValida] } })
    expect(wrapper.text()).toContain(alertaValida.mensaje)
    const boton = wrapper.find('button')
    expect(boton.exists()).toBe(true)
    await boton.trigger('click')
    expect(wrapper.emitted('resolver')).toBeTruthy()
    expect(wrapper.emitted('resolver')?.[0]).toEqual([alertaValida.id])
  })

  it('no muestra botón para alertas resueltas', () => {
    const wrapper = mount(AlertsPanel, {
      props: { alertas: [{ ...alertaValida, esta_resuelta: true }] },
    })
    expect(wrapper.find('button').exists()).toBe(false)
  })
})

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import TablaDispositivos from '@/features/telemetria/components/TablaDispositivos.vue'
import { dispositivoValido } from '../fixtures'

describe('features/telemetria/components/TablaDispositivos', () => {
  it('muestra mensaje vacío sin dispositivos', () => {
    const wrapper = mount(TablaDispositivos, {
      props: { dispositivos: [], seleccionadoId: null },
    })
    expect(wrapper.text()).toContain('Sin dispositivos')
  })

  it('renderiza columnas y emite selección al hacer clic en una fila', async () => {
    const wrapper = mount(TablaDispositivos, {
      props: { dispositivos: [dispositivoValido], seleccionadoId: 'dev-1' },
    })
    const fila = wrapper.find('tbody tr')
    expect(fila.exists()).toBe(true)
    expect(fila.text()).toContain(dispositivoValido.nombre)
    expect(fila.text()).toContain(dispositivoValido.modelo)
    expect(fila.text()).toContain(dispositivoValido.estado)
    await fila.trigger('click')
    expect(wrapper.emitted('seleccionar')?.[0]).toEqual(['dev-1'])
  })

  it('emite configurar al hacer clic en el boton de configuracion sin emitir seleccionar', async () => {
    const wrapper = mount(TablaDispositivos, {
      props: { dispositivos: [dispositivoValido], seleccionadoId: 'dev-1' },
    })
    const botonConfig = wrapper.find('[data-test="btn-configurar-dispositivo"]')
    expect(botonConfig.exists()).toBe(true)
    await botonConfig.trigger('click')
    expect(wrapper.emitted('configurar')?.[0]).toEqual([dispositivoValido])
    expect(wrapper.emitted('seleccionar')).toBeUndefined()
  })

  it('emite cargas al hacer clic en el boton de cargas sin emitir seleccionar', async () => {
    const wrapper = mount(TablaDispositivos, {
      props: { dispositivos: [dispositivoValido], seleccionadoId: 'dev-1' },
    })
    const botonCargas = wrapper.find('[data-test="btn-cargas-dispositivo"]')
    expect(botonCargas.exists()).toBe(true)
    await botonCargas.trigger('click')
    expect(wrapper.emitted('cargas')?.[0]).toEqual(['dev-1'])
    expect(wrapper.emitted('seleccionar')).toBeUndefined()
  })
})

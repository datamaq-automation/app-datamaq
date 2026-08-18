import { shallowMount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import LoginView from '@/features/auth/views/LoginView.vue'

describe('features/auth/views/LoginView', () => {
  it('renderiza encabezado y formulario', () => {
    const wrapper = shallowMount(LoginView)
    expect(wrapper.find('h1').text()).toBe('DataMaq')
    expect(wrapper.findComponent({ name: 'LoginForm' }).exists()).toBe(true)
  })

  it('renderiza enlace de retorno al sitio institucional', () => {
    const wrapper = shallowMount(LoginView)
    const link = wrapper.find('a[href="https://datamaq.com.ar"]')
    expect(link.exists()).toBe(true)
    expect(link.text()).toBe('Volver a datamaq.com.ar')
  })
})

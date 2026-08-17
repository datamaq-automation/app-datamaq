import { shallowMount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import LoginView from '@/features/auth/views/LoginView.vue'

describe('features/auth/views/LoginView', () => {
  it('renderiza encabezado y formulario', () => {
    const wrapper = shallowMount(LoginView)
    expect(wrapper.find('h1').text()).toBe('DataMaq')
    expect(wrapper.findComponent({ name: 'LoginForm' }).exists()).toBe(true)
  })
})

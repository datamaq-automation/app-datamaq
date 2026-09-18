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

  it('renderiza enlaces seguros a Términos de Servicio y Privacidad (ISO 27001 / Ley 25.326)', () => {
    const wrapper = shallowMount(LoginView)

    const linkTerminos = wrapper.find('[data-test="enlace-terminos"]')
    expect(linkTerminos.exists()).toBe(true)
    expect(linkTerminos.attributes('href')).toBe('https://datamaq.com.ar/legal#terminos')
    expect(linkTerminos.attributes('target')).toBe('_blank')
    expect(linkTerminos.attributes('rel')).toContain('noopener')
    expect(linkTerminos.attributes('rel')).toContain('noreferrer')

    const linkPrivacidad = wrapper.find('[data-test="enlace-privacidad"]')
    expect(linkPrivacidad.exists()).toBe(true)
    expect(linkPrivacidad.attributes('href')).toBe('https://datamaq.com.ar/legal#privacidad')
    expect(linkPrivacidad.attributes('target')).toBe('_blank')
    expect(linkPrivacidad.attributes('rel')).toContain('noopener')
    expect(linkPrivacidad.attributes('rel')).toContain('noreferrer')
  })
})

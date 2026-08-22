import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { defineComponent, h } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { cerrarSesionMock, routeState } = vi.hoisted(() => ({
  cerrarSesionMock: vi.fn(),
  routeState: { name: 'dashboard' as string | symbol | null | undefined },
}))

vi.mock('@/features/auth/composables/useLogin', () => ({
  useLogin: () => ({
    cargando: false,
    error: null,
    iniciarSesion: vi.fn(),
    cerrarSesion: cerrarSesionMock,
  }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => routeState,
  useRouter: () => ({ push: vi.fn() }),
}))

import App from '@/App.vue'
import { useAuthStore } from '@/features/auth/stores/authStore'

const stubs = {
  RouterView: true,
  RouterLink: defineComponent({
    props: { to: { type: [String, Object], default: undefined } },
    setup(_props, { slots }) {
      return () => h('a', null, slots.default?.())
    },
  }),
}

describe('App', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    cerrarSesionMock.mockReset()
    routeState.name = 'dashboard'
  })

  it('no muestra cabecera sin sesión', () => {
    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('header').exists()).toBe(false)
  })

  it('renderiza skip-link y footer siempre', () => {
    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('a.skip-link').exists()).toBe(true)
    expect(wrapper.find('footer').exists()).toBe(true)
  })

  it('muestra cabecera con sesión activa', () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('header').exists()).toBe(true)
  })

  it('muestra cabecera en /perfil con sesión activa', () => {
    routeState.name = 'perfil'
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('header').exists()).toBe(true)
  })

  it('muestra enlace Mi cuenta en la cabecera', () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('header').text()).toContain('Mi cuenta')
  })

  it('llama cerrarSesion al pulsar Salir', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    await wrapper.find('[data-test="boton-salir"]').trigger('click')
    expect(cerrarSesionMock).toHaveBeenCalled()
  })

  it('alterna tema entre dark y light al pulsar el boton de tema', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    const botonTema = wrapper.find('[data-test="boton-tema"]')
    expect(botonTema.exists()).toBe(true)

    await botonTema.trigger('click')
    expect(localStorage.getItem('datamaq_theme')).toBe('light')

    await botonTema.trigger('click')
    expect(localStorage.getItem('datamaq_theme')).toBe('dark')
  })

  it('renderiza el badge de versión', () => {
    const wrapper = mount(App, { global: { stubs } })
    expect(wrapper.find('.version-badge').exists()).toBe(true)
  })

  it('el logo del header enlaza al sitio institucional con sesión activa', () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs } })
    const logo = wrapper.find('header a[aria-label="DataMaq, sitio institucional"]')
    expect(logo.exists()).toBe(true)
    expect(logo.attributes('href')).toBe('https://datamaq.com.ar')
    expect(logo.attributes('target')).toBeUndefined()
  })
})

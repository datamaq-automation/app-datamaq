import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

const { cerrarSesionMock } = vi.hoisted(() => ({ cerrarSesionMock: vi.fn() }))

vi.mock('@/features/auth/composables/useLogin', () => ({
  useLogin: () => ({
    cargando: false,
    error: null,
    iniciarSesion: vi.fn(),
    cerrarSesion: cerrarSesionMock,
  }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ name: 'dashboard' }),
  useRouter: () => ({ push: vi.fn() }),
}))

import App from '@/App.vue'
import { useAuthStore } from '@/features/auth/stores/authStore'

describe('App', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    cerrarSesionMock.mockReset()
  })

  it('no muestra cabecera sin sesión', () => {
    const wrapper = mount(App, { global: { stubs: { RouterView: true } } })
    expect(wrapper.find('header').exists()).toBe(false)
  })

  it('renderiza skip-link y footer siempre', () => {
    const wrapper = mount(App, { global: { stubs: { RouterView: true } } })
    expect(wrapper.find('a.skip-link').exists()).toBe(true)
    expect(wrapper.find('footer').exists()).toBe(true)
  })

  it('muestra cabecera con sesión activa', () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs: { RouterView: true } } })
    expect(wrapper.find('header').exists()).toBe(true)
  })

  it('llama cerrarSesion al pulsar Salir', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(App, { global: { stubs: { RouterView: true } } })
    await wrapper.find('header button').trigger('click')
    expect(cerrarSesionMock).toHaveBeenCalled()
  })
})

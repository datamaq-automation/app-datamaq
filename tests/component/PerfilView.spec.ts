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

import PerfilView from '@/features/auth/views/PerfilView.vue'
import { useAuthStore } from '@/features/auth/stores/authStore'

describe('PerfilView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    cerrarSesionMock.mockReset()
  })

  it('muestra usuario y rol de la sesión', () => {
    useAuthStore().restaurarSesion({ usuario: 'agustin', rol: 'admin' })
    const wrapper = mount(PerfilView)
    expect(wrapper.text()).toContain('agustin')
    expect(wrapper.text()).toContain('admin')
  })

  it('muestra "—" cuando el rol es null', () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const wrapper = mount(PerfilView)
    expect(wrapper.text()).toContain('—')
  })

  it('llama a cerrarSesion al pulsar Salir', async () => {
    useAuthStore().restaurarSesion({ usuario: 'agustin', rol: 'admin' })
    const wrapper = mount(PerfilView)
    await wrapper.find('button').trigger('click')
    expect(cerrarSesionMock).toHaveBeenCalled()
  })
})

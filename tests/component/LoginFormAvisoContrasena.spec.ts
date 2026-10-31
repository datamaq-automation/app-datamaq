import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { queryMock } = vi.hoisted(() => ({ queryMock: {} as Record<string, string> }))

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: queryMock }),
}))

vi.mock('@/features/auth/composables/useLogin', () => ({
  useLogin: () => ({
    cargando: false,
    error: null,
    iniciarSesion: vi.fn(),
    verificarCodigo2FA: vi.fn(),
    solicitarRecuperacion: vi.fn(),
    cerrarSesion: vi.fn(),
  }),
}))

import { AVISO_ROL_RETIRADO } from '@/features/auth/avisos'
import LoginForm from '@/features/auth/components/LoginForm.vue'

describe('LoginForm: aviso tras cambiar la contraseña', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    for (const clave of Object.keys(queryMock)) delete queryMock[clave]
  })

  it('muestra el aviso cuando la URL trae aviso=contrasena_cambiada', () => {
    queryMock.aviso = 'contrasena_cambiada'
    const wrapper = mount(LoginForm)
    expect(wrapper.find('[data-test="aviso-login"]').text()).toBe(
      'Cambiaste tu contraseña. Iniciá sesión con la nueva.',
    )
  })

  it('muestra el aviso de rol retirado cuando la URL trae aviso=rol_retirado', () => {
    queryMock.aviso = 'rol_retirado'
    const wrapper = mount(LoginForm)
    expect(wrapper.find('[data-test="aviso-login"]').text()).toBe(AVISO_ROL_RETIRADO)
  })

  it('no muestra el aviso sin el parámetro', () => {
    const wrapper = mount(LoginForm)
    expect(wrapper.find('[data-test="aviso-login"]').exists()).toBe(false)
  })
})

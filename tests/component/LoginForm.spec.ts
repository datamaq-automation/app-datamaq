import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { estado, iniciarSesionMock } = vi.hoisted(() => ({
  estado: { cargando: false, error: null as string | null },
  iniciarSesionMock: vi.fn(),
}))

vi.mock('@/features/auth/composables/useLogin', () => ({
  useLogin: () => ({
    cargando: estado.cargando,
    error: estado.error,
    iniciarSesion: iniciarSesionMock,
    cerrarSesion: vi.fn(),
  }),
}))

import LoginForm from '@/features/auth/components/LoginForm.vue'

describe('features/auth/components/LoginForm', () => {
  beforeEach(() => {
    estado.error = null
    estado.cargando = false
    iniciarSesionMock.mockReset()
  })

  it('renderiza inputs y botón de envío', () => {
    const wrapper = mount(LoginForm)
    expect(wrapper.find('#usuario').exists()).toBe(true)
    expect(wrapper.find('#contrasena').exists()).toBe(true)
    expect(wrapper.find('button[type="submit"]').exists()).toBe(true)
  })

  it('envía credenciales al enviar el formulario', async () => {
    const wrapper = mount(LoginForm)
    await wrapper.find('#usuario').setValue('operador')
    await wrapper.find('#contrasena').setValue('1234')
    await wrapper.find('form').trigger('submit')
    expect(iniciarSesionMock).toHaveBeenCalledWith({ usuario: 'operador', contrasena: '1234' })
  })

  it('muestra mensaje de error', () => {
    estado.error = 'credenciales inválidas'
    const wrapper = mount(LoginForm)
    expect(wrapper.get('[role="alert"]').text()).toBe('credenciales inválidas')
  })

  it('muestra texto de carga y deshabilita el botón', () => {
    estado.cargando = true
    const wrapper = mount(LoginForm)
    expect(wrapper.find('button').text()).toContain('Ingresando')
    expect(wrapper.find('button').attributes('disabled')).toBeDefined()
  })
})

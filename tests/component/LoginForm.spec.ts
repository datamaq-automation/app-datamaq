import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAuthStore } from '@/features/auth/stores/authStore'

const { estado, iniciarSesionMock, verificarCodigo2FAMock, solicitarRecuperacionMock } = vi.hoisted(
  () => ({
    estado: { cargando: false, error: null as string | null },
    iniciarSesionMock: vi.fn(),
    verificarCodigo2FAMock: vi.fn(),
    solicitarRecuperacionMock: vi.fn(),
  }),
)

vi.mock('@/features/auth/composables/useLogin', () => ({
  useLogin: () => ({
    cargando: estado.cargando,
    error: estado.error,
    iniciarSesion: iniciarSesionMock,
    verificarCodigo2FA: verificarCodigo2FAMock,
    solicitarRecuperacion: solicitarRecuperacionMock,
    cerrarSesion: vi.fn(),
  }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: {} }),
}))

import LoginForm from '@/features/auth/components/LoginForm.vue'

describe('features/auth/components/LoginForm', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    estado.error = null
    estado.cargando = false
    iniciarSesionMock.mockReset()
    verificarCodigo2FAMock.mockReset()
    solicitarRecuperacionMock.mockReset()
  })

  it('renderiza inputs y botón de envío', () => {
    const wrapper = mount(LoginForm)
    expect(wrapper.find('#usuario').exists()).toBe(true)
    expect(wrapper.find('#contrasena').exists()).toBe(true)
    expect(wrapper.find('button[type="submit"]').exists()).toBe(true)
  })

  it('no ofrece acceso de invitado (decisión del dueño: frontend sin invitado)', () => {
    const wrapper = mount(LoginForm)
    expect(wrapper.text().toLowerCase()).not.toContain('invitado')
    expect(wrapper.find('[data-testid="entrar-invitado"]').exists()).toBe(false)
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
    const botonSubmit = wrapper.find('button[type="submit"]')
    expect(botonSubmit.text()).toContain('Ingresando')
    expect(botonSubmit.attributes('disabled')).toBeDefined()
  })

  it('renderiza paso de 2FA cuando el store tiene mfaPendiente activo y permite cambiar checkbox de recordar dispositivo', async () => {
    const auth = useAuthStore()
    auth.setMfaPendiente('operador@datamaq.com.ar', 'token-mfa-123')

    const wrapper = mount(LoginForm)

    expect(wrapper.text()).toContain('Verificación de dos factores')
    expect(wrapper.find('#codigo2fa').exists()).toBe(true)

    const checkRecordar = wrapper.find('[data-test="check-recordar-dispositivo"]')
    expect(checkRecordar.exists()).toBe(true)
    expect((checkRecordar.element as HTMLInputElement).checked).toBe(true)

    await wrapper.find('#codigo2fa').setValue('123456')
    expect(verificarCodigo2FAMock).toHaveBeenCalledWith('123456', true)
  })

  it('permite abrir y cerrar el modal de recuperación de contraseña', async () => {
    const wrapper = mount(LoginForm)
    const btnOlvido = wrapper.find('button.text-dm-primary')
    expect(btnOlvido.exists()).toBe(true)

    await btnOlvido.trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Recuperar contraseña')

    const btnCancelar = wrapper.findAll('button').find((b) => b.text().includes('Cancelar'))
    await btnCancelar?.trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })
})

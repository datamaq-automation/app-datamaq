import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { estado, restablecerClaveMock, pushMock, queryMock } = vi.hoisted(() => ({
  estado: { cargando: false, error: null as string | null },
  restablecerClaveMock: vi.fn(),
  pushMock: vi.fn(),
  queryMock: { token: 'jwt-token-valido' },
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: queryMock }),
  useRouter: () => ({ push: pushMock }),
}))

vi.mock('@/features/auth/composables/useLogin', () => ({
  useLogin: () => ({
    cargando: estado.cargando,
    error: estado.error,
    iniciarSesion: vi.fn(),
    verificarCodigo2FA: vi.fn(),
    solicitarRecuperacion: vi.fn(),
    restablecerClave: restablecerClaveMock,
    entrarComoInvitado: vi.fn(),
    cerrarSesion: vi.fn(),
  }),
}))

import RestablecerContrasenaView from '@/features/auth/views/RestablecerContrasenaView.vue'

describe('features/auth/views/RestablecerContrasenaView', () => {
  beforeEach(() => {
    estado.error = null
    estado.cargando = false
    queryMock.token = 'jwt-token-valido'
    restablecerClaveMock.mockReset()
    pushMock.mockReset()
  })

  it('muestra advertencia cuando el token no está presente en la URL', () => {
    queryMock.token = ''
    const wrapper = mount(RestablecerContrasenaView)

    expect(wrapper.text()).toContain('El enlace de recuperación es inválido')
    expect(wrapper.find('input').exists()).toBe(false)
  })

  it('renderiza inputs de contraseña cuando hay token válido', () => {
    const wrapper = mount(RestablecerContrasenaView)

    expect(wrapper.find('#nueva-contrasena').exists()).toBe(true)
    expect(wrapper.find('#confirmar-contrasena').exists()).toBe(true)
  })

  it('rechaza contraseñas que no coinciden sin llamar al servicio', async () => {
    const wrapper = mount(RestablecerContrasenaView)

    await wrapper.find('#nueva-contrasena').setValue('Password1234')
    await wrapper.find('#confirmar-contrasena').setValue('PasswordDiferente')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.text()).toContain('Las contraseñas no coinciden')
    expect(restablecerClaveMock).not.toHaveBeenCalled()
  })

  it('envía nueva contraseña cuando coinciden y muestra mensaje de éxito', async () => {
    restablecerClaveMock.mockResolvedValue(true)
    const wrapper = mount(RestablecerContrasenaView)

    await wrapper.find('#nueva-contrasena').setValue('PasswordSegura2026!')
    await wrapper.find('#confirmar-contrasena').setValue('PasswordSegura2026!')
    await wrapper.find('form').trigger('submit')

    expect(restablecerClaveMock).toHaveBeenCalledWith('jwt-token-valido', 'PasswordSegura2026!')
    expect(wrapper.text()).toContain('Contraseña restablecida exitosamente')

    const btnLogin = wrapper.findAll('button').find((b) => b.text().includes('Iniciar sesión'))
    await btnLogin?.trigger('click')
    expect(pushMock).toHaveBeenCalledWith('/login')
  })

  it('rechaza contraseñas de menos de 8 caracteres', async () => {
    const wrapper = mount(RestablecerContrasenaView)

    await wrapper.find('#nueva-contrasena').setValue('12345')
    await wrapper.find('#confirmar-contrasena').setValue('12345')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.text()).toContain('debe tener al menos 8 caracteres')
    expect(restablecerClaveMock).not.toHaveBeenCalled()
  })
})

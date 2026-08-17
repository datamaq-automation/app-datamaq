import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { ApiError } from '@/core/http/client'
import { useLogin } from '@/features/auth/composables/useLogin'
import { useAuthStore } from '@/features/auth/stores/authStore'

const { loginMock, pushMock } = vi.hoisted(() => ({
  loginMock: vi.fn(),
  pushMock: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}))

vi.mock('@/core/services/auth', () => ({
  login: loginMock,
}))

describe('features/auth/composables/useLogin', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    loginMock.mockReset()
    pushMock.mockReset()
  })

  it('inicia sesión con el servicio y navega al dashboard', async () => {
    loginMock.mockResolvedValue({ token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const { iniciarSesion } = useLogin()

    const ok = await iniciarSesion({ usuario: 'operador@planta.local', contrasena: 'secreto' })

    expect(ok).toBe(true)
    expect(loginMock).toHaveBeenCalledWith({
      usuario: 'operador@planta.local',
      contrasena: 'secreto',
    })
    expect(useAuthStore().usuario).toBe('operador@planta.local')
    expect(pushMock).toHaveBeenCalledWith('/')
  })

  it('rechaza credenciales vacías sin llamar al servicio', async () => {
    const { error, iniciarSesion } = useLogin()

    const ok = await iniciarSesion({ usuario: '', contrasena: 'secreto' })

    expect(ok).toBe(false)
    expect(error.value).toBeTruthy()
    expect(loginMock).not.toHaveBeenCalled()
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('muestra mensaje amigable ante 401 y no navega', async () => {
    loginMock.mockRejectedValue(new ApiError('credenciales_invalidas', 401))
    const { error, iniciarSesion } = useLogin()

    const ok = await iniciarSesion({ usuario: 'operador', contrasena: 'mal' })

    expect(ok).toBe(false)
    expect(error.value).toBe('Usuario o contraseña incorrectos')
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('muestra mensaje amigable ante 403 y no navega', async () => {
    loginMock.mockRejectedValue(new ApiError('usuario_inactivo', 403))
    const { error, iniciarSesion } = useLogin()

    const ok = await iniciarSesion({ usuario: 'operador', contrasena: 'x' })

    expect(ok).toBe(false)
    expect(error.value).toBe('La cuenta está deshabilitada')
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('muestra mensaje amigable ante 422', async () => {
    loginMock.mockRejectedValue(new ApiError('Datos de entrada inválidos', 422))
    const { error, iniciarSesion } = useLogin()

    const ok = await iniciarSesion({ usuario: 'operador', contrasena: 'x' })

    expect(ok).toBe(false)
    expect(error.value).toBe('Datos de entrada inválidos')
  })

  it('muestra mensaje de red sin status', async () => {
    loginMock.mockRejectedValue(new ApiError('Error de red inesperado'))
    const { error, iniciarSesion } = useLogin()

    const ok = await iniciarSesion({ usuario: 'operador', contrasena: 'x' })

    expect(ok).toBe(false)
    expect(error.value).toBe('Error de red inesperado')
  })

  it('cierra sesión y navega a login', async () => {
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const { cerrarSesion } = useLogin()

    await cerrarSesion()

    expect(useAuthStore().estaAutenticado).toBe(false)
    expect(pushMock).toHaveBeenCalledWith('/login')
  })
})

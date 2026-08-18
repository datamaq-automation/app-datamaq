import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { ApiError } from '@/core/http/client'
import { useLogin } from '@/features/auth/composables/useLogin'
import { useAuthStore } from '@/features/auth/stores/authStore'

const { loginMock, logoutMock, invitadoMock, pushMock } = vi.hoisted(() => ({
  loginMock: vi.fn(),
  logoutMock: vi.fn(),
  invitadoMock: vi.fn(),
  pushMock: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}))

vi.mock('@/core/services/auth', () => ({
  login: loginMock,
  logout: logoutMock,
  entrarComoInvitado: invitadoMock,
}))

describe('features/auth/composables/useLogin', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    sessionStorage.clear()
    loginMock.mockReset()
    logoutMock.mockReset()
    invitadoMock.mockReset()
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

  it('muestra detail del backend ante 429 sin Retry-After', async () => {
    loginMock.mockRejectedValue(new ApiError('Demasiados intentos, reintentá más tarde', 429))
    const { error, iniciarSesion } = useLogin()

    const ok = await iniciarSesion({ usuario: 'operador', contrasena: 'x' })

    expect(ok).toBe(false)
    expect(error.value).toBe('Demasiados intentos, reintentá más tarde')
  })

  it('muestra segundos ante 429 con Retry-After', async () => {
    loginMock.mockRejectedValue(new ApiError('Demasiados intentos, reintentá más tarde', 429, 45))
    const { error, iniciarSesion } = useLogin()

    const ok = await iniciarSesion({ usuario: 'operador', contrasena: 'x' })

    expect(ok).toBe(false)
    expect(error.value).toBe('Demasiados intentos, reintentá en 45 segundos')
  })

  it('muestra mensaje de red sin status', async () => {
    loginMock.mockRejectedValue(new ApiError('Error de red inesperado'))
    const { error, iniciarSesion } = useLogin()

    const ok = await iniciarSesion({ usuario: 'operador', contrasena: 'x' })

    expect(ok).toBe(false)
    expect(error.value).toBe('Error de red inesperado')
  })

  it('cierra sesión llamando al backend, limpia y navega a login', async () => {
    logoutMock.mockResolvedValue(undefined)
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const { cerrarSesion } = useLogin()

    await cerrarSesion()

    expect(logoutMock).toHaveBeenCalled()
    expect(useAuthStore().estaAutenticado).toBe(false)
    expect(pushMock).toHaveBeenCalledWith('/login')
  })

  it('cierra sesión local incluso si el logout del backend falla', async () => {
    logoutMock.mockRejectedValue(new ApiError('no autenticado', 401))
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const { cerrarSesion } = useLogin()

    await cerrarSesion()

    expect(useAuthStore().estaAutenticado).toBe(false)
    expect(pushMock).toHaveBeenCalledWith('/login')
  })

  it('entra como invitado, fija sesión invitado y navega al dashboard', async () => {
    invitadoMock.mockResolvedValue({ token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const { entrarComoInvitado } = useLogin()

    const ok = await entrarComoInvitado()

    expect(ok).toBe(true)
    expect(invitadoMock).toHaveBeenCalledTimes(1)
    expect(useAuthStore().usuario).toBe('invitado')
    expect(useAuthStore().rol).toBe('invitado')
    expect(pushMock).toHaveBeenCalledWith('/')
  })

  it('entrarComoInvitado muestra error 429 y no navega', async () => {
    invitadoMock.mockRejectedValue(new ApiError('Demasiados intentos, reintentá más tarde', 429))
    const { error, entrarComoInvitado } = useLogin()

    const ok = await entrarComoInvitado()

    expect(ok).toBe(false)
    expect(error.value).toBe('Demasiados intentos, reintentá más tarde')
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('loguea auth:login:fallo ante credenciales inválidas', async () => {
    loginMock.mockRejectedValue(new ApiError('credenciales_invalidas', 401))
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { iniciarSesion } = useLogin()

    await iniciarSesion({ usuario: 'operador', contrasena: 'mal' })

    expect(consoleSpy).toHaveBeenCalledWith(
      '[datamaq]',
      'auth:login:fallo',
      expect.objectContaining({ status: 401 }),
    )
    consoleSpy.mockRestore()
  })

  it('loguea auth:invitado:fallo ante 404 (D-04 no implementado)', async () => {
    invitadoMock.mockRejectedValue(new ApiError('no encontrado', 404))
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { entrarComoInvitado } = useLogin()

    await entrarComoInvitado()

    expect(consoleSpy).toHaveBeenCalledWith(
      '[datamaq]',
      'auth:invitado:fallo',
      expect.objectContaining({ status: 404 }),
    )
    consoleSpy.mockRestore()
  })

  it('loguea auth:login:ok al iniciar sesión', async () => {
    loginMock.mockResolvedValue({ token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {})
    const { iniciarSesion } = useLogin()

    await iniciarSesion({ usuario: 'operador', contrasena: 'secreto' })

    expect(infoSpy).toHaveBeenCalledWith(
      '[datamaq]',
      'auth:login:ok',
      expect.objectContaining({ usuario: 'operador' }),
    )
    infoSpy.mockRestore()
  })

  it('loguea auth:invitado:ok al entrar como invitado', async () => {
    invitadoMock.mockResolvedValue({ token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {})
    const { entrarComoInvitado } = useLogin()

    await entrarComoInvitado()

    expect(infoSpy).toHaveBeenCalledWith('[datamaq]', 'auth:invitado:ok', {})
    infoSpy.mockRestore()
  })

  it('loguea auth:logout:fallo (info) si el backend rechaza el cierre', async () => {
    logoutMock.mockRejectedValue(new ApiError('no autenticado', 401))
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {})
    const { cerrarSesion } = useLogin()

    await cerrarSesion()

    expect(infoSpy).toHaveBeenCalledWith(
      '[datamaq]',
      'auth:logout:fallo',
      expect.objectContaining({ status: 401 }),
    )
    infoSpy.mockRestore()
  })
})

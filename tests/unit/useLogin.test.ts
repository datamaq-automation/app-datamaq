import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { ApiError } from '@/core/http/client'
import { useLogin } from '@/features/auth/composables/useLogin'
import { useAuthStore } from '@/features/auth/stores/authStore'

const {
  loginMock,
  logoutMock,
  invitadoMock,
  pushMock,
  verificar2FAMock,
  solicitarRecuperacionMock,
  restablecerContrasenaMock,
  meMock,
} = vi.hoisted(() => ({
  loginMock: vi.fn(),
  logoutMock: vi.fn(),
  invitadoMock: vi.fn(),
  pushMock: vi.fn(),
  verificar2FAMock: vi.fn(),
  solicitarRecuperacionMock: vi.fn(),
  restablecerContrasenaMock: vi.fn(),
  meMock: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}))

vi.mock('@/core/services/auth', () => ({
  login: loginMock,
  logout: logoutMock,
  entrarComoInvitado: invitadoMock,
  verificar2FA: verificar2FAMock,
  solicitarRecuperacionContrasena: solicitarRecuperacionMock,
  restablecerContrasena: restablecerContrasenaMock,
  obtenerUsuarioActual: meMock,
}))

describe('features/auth/composables/useLogin', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    sessionStorage.clear()
    loginMock.mockReset()
    logoutMock.mockReset()
    invitadoMock.mockReset()
    pushMock.mockReset()
    verificar2FAMock.mockReset()
    solicitarRecuperacionMock.mockReset()
    restablecerContrasenaMock.mockReset()
    meMock.mockReset()
    meMock.mockRejectedValue(new ApiError('no autenticado', 401))
  })

  it('tras el login hidrata rol y organización desde /me, conservando la expiración', async () => {
    loginMock.mockResolvedValue({ token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    meMock.mockResolvedValue({ usuario: 'root@datamaq.com.ar', rol: 'superadmin' })
    const { iniciarSesion } = useLogin()

    await iniciarSesion({ usuario: 'root@datamaq.com.ar', contrasena: 'secreto' })

    const auth = useAuthStore()
    expect(auth.esSuperAdmin).toBe(true)
    expect(auth.sesion?.expiraEnMs).toBe(Date.parse('2099-01-01T00:00:00Z'))
    expect(meMock.mock.invocationCallOrder[0]).toBeLessThan(pushMock.mock.invocationCallOrder[0]!)
  })

  it('si /me falla tras el login, la sesión sigue abierta sin rol y navega igual', async () => {
    loginMock.mockResolvedValue({ token: 'jwt' })
    meMock.mockRejectedValue(new ApiError('error interno', 500))
    const { iniciarSesion } = useLogin()

    const ok = await iniciarSesion({ usuario: 'root@datamaq.com.ar', contrasena: 'secreto' })

    expect(ok).toBe(true)
    expect(useAuthStore().estaAutenticado).toBe(true)
    expect(useAuthStore().rol).toBeNull()
    expect(pushMock).toHaveBeenCalledWith('/')
  })

  it('tras el 2FA también hidrata el rol desde /me', async () => {
    verificar2FAMock.mockResolvedValue({ token: 'jwt' })
    meMock.mockResolvedValue({ usuario: 'root@datamaq.com.ar', rol: 'superadmin' })
    const auth = useAuthStore()
    auth.setMfaPendiente('root@datamaq.com.ar', 'mfa')
    const { verificarCodigo2FA } = useLogin()

    await verificarCodigo2FA('123456')

    expect(auth.esSuperAdmin).toBe(true)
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
    const dispatchSpy = vi.spyOn(window, 'dispatchEvent')
    const { cerrarSesion } = useLogin()

    await cerrarSesion()

    expect(logoutMock).toHaveBeenCalled()
    expect(useAuthStore().estaAutenticado).toBe(false)
    expect(dispatchSpy).toHaveBeenCalledWith(expect.objectContaining({ type: 'auth:logout' }))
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
      expect.stringMatching(/^\[datamaq\] /),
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
      expect.stringMatching(/^\[datamaq\] /),
      'auth:invitado:fallo',
      expect.objectContaining({ status: 404 }),
    )
    consoleSpy.mockRestore()
  })

  it('loguea auth:login:ok al iniciar sesión', async () => {
    loginMock.mockResolvedValue({ token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    localStorage.setItem('datamaq_debug', 'true')
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {})
    const { iniciarSesion } = useLogin()

    await iniciarSesion({ usuario: 'operador', contrasena: 'secreto' })

    expect(infoSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^\[datamaq\] /),
      'auth:login:ok',
      expect.objectContaining({ usuario: 'operador' }),
    )
    infoSpy.mockRestore()
    localStorage.removeItem('datamaq_debug')
  })

  it('loguea auth:invitado:ok al entrar como invitado', async () => {
    invitadoMock.mockResolvedValue({ token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    localStorage.setItem('datamaq_debug', 'true')
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {})
    const { entrarComoInvitado } = useLogin()

    await entrarComoInvitado()

    expect(infoSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^\[datamaq\] /),
      'auth:invitado:ok',
      { version: 'dev' },
    )
    infoSpy.mockRestore()
    localStorage.removeItem('datamaq_debug')
  })

  it('loguea auth:logout:fallo (warn) si el backend rechaza el cierre', async () => {
    logoutMock.mockRejectedValue(new ApiError('no autenticado', 401))
    useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { cerrarSesion } = useLogin()

    await cerrarSesion()

    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^\[datamaq\] /),
      'auth:logout:fallo',
      expect.objectContaining({ status: 401 }),
    )
    warnSpy.mockRestore()
  })

  it('si login requiere 2FA, fija mfaPendiente y no navega al dashboard', async () => {
    loginMock.mockResolvedValue({
      require_2fa: true,
      mfa_token: 'mfa-temp-token',
    })
    const { iniciarSesion } = useLogin()

    const ok = await iniciarSesion({ usuario: 'contacto@datamaq.com.ar', contrasena: 'secreto' })

    expect(ok).toBe(false)
    expect(useAuthStore().requiere2FA).toBe(true)
    expect(useAuthStore().mfaPendiente).toEqual({
      usuario: 'contacto@datamaq.com.ar',
      mfaToken: 'mfa-temp-token',
    })
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('verificarCodigo2FA completa el inicio de sesión y navega al dashboard', async () => {
    verificar2FAMock.mockResolvedValue({ token: 'jwt-final', expira_en: '2099-01-01T00:00:00Z' })
    const store = useAuthStore()
    store.setMfaPendiente('contacto@datamaq.com.ar', 'mfa-temp-token')

    const { verificarCodigo2FA } = useLogin()
    const ok = await verificarCodigo2FA('123456', true)

    expect(ok).toBe(true)
    expect(verificar2FAMock).toHaveBeenCalledWith({
      mfa_token: 'mfa-temp-token',
      codigo: '123456',
      recordar_dispositivo: true,
    })
    expect(store.estaAutenticado).toBe(true)
    expect(store.requiere2FA).toBe(false)
    expect(pushMock).toHaveBeenCalledWith('/')
  })

  it('solicitarRecuperacion llama al servicio y retorna el mensaje', async () => {
    solicitarRecuperacionMock.mockResolvedValue({
      exito: true,
      mensaje: 'Correo de recuperación enviado',
    })
    const { solicitarRecuperacion } = useLogin()

    const msg = await solicitarRecuperacion('contacto@datamaq.com.ar')
    expect(msg).toBe('Correo de recuperación enviado')
    expect(solicitarRecuperacionMock).toHaveBeenCalledWith({
      usuario: 'contacto@datamaq.com.ar',
    })
  })

  it('restablecerClave envía token y clave nueva al servicio', async () => {
    restablecerContrasenaMock.mockResolvedValue({ exito: true, mensaje: 'Clave restablecida' })
    const { restablecerClave } = useLogin()

    const ok = await restablecerClave('jwt-token-reset', 'NuevaClaveSegura2026!')
    expect(ok).toBe(true)
    expect(restablecerContrasenaMock).toHaveBeenCalledWith({
      token: 'jwt-token-reset',
      nueva_contrasena: 'NuevaClaveSegura2026!',
    })
  })
})

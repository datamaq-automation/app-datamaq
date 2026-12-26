import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { ApiError } from '@/core/http/client'
import { AVISO_ROL_RETIRADO } from '@/features/auth/avisos'
import { useLogin } from '@/features/auth/composables/useLogin'
import { useAuthStore } from '@/features/auth/stores/authStore'

const {
  loginMock,
  logoutMock,
  pushMock,
  verificar2FAMock,
  solicitarRecuperacionMock,
  restablecerContrasenaMock,
  meMock,
  rutaActual,
} = vi.hoisted(() => ({
  loginMock: vi.fn(),
  logoutMock: vi.fn(),
  pushMock: vi.fn(),
  verificar2FAMock: vi.fn(),
  solicitarRecuperacionMock: vi.fn(),
  restablecerContrasenaMock: vi.fn(),
  meMock: vi.fn(),
  rutaActual: { value: { query: {} as Record<string, unknown> } },
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock, currentRoute: rutaActual }),
}))

vi.mock('@/core/services/auth', () => ({
  login: loginMock,
  logout: logoutMock,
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
    pushMock.mockReset()
    rutaActual.value.query = {}
    verificar2FAMock.mockReset()
    solicitarRecuperacionMock.mockReset()
    restablecerContrasenaMock.mockReset()
    meMock.mockReset()
    meMock.mockRejectedValue(new ApiError('no autenticado', 401))
  })

  it.each([
    ['/asistencia/casos/caso-1', '/asistencia/casos/caso-1'],
    ['//otro-sitio.test', '/'],
    ['/\\otro-sitio.test', '/'],
    ['https://otro-sitio.test', '/'],
  ])('tras el login, redirect %s lleva a %s', async (redirect, destino) => {
    rutaActual.value.query = { redirect }
    loginMock.mockResolvedValue({ token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    await useLogin().iniciarSesion({ usuario: 'u@ejemplo.test', contrasena: 'clave-de-prueba' })
    expect(pushMock).toHaveBeenCalledWith(destino)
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

  it('si /me falla tras el login, loguea auth:me:fallo con endpoint y request_id, no auth:login:fallo', async () => {
    loginMock.mockResolvedValue({ token: 'jwt' })
    meMock.mockRejectedValue(
      new ApiError(
        'Usuario o contraseña incorrectos',
        401,
        undefined,
        'req-123',
        'credenciales_invalidas',
      ),
    )
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { iniciarSesion } = useLogin()

    await iniciarSesion({ usuario: 'root@datamaq.com.ar', contrasena: 'secreto' })

    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^\[datamaq\] /),
      'auth:me:fallo',
      expect.objectContaining({
        endpoint: 'GET /api/v1/auth/me',
        status: 401,
        codigo: 'credenciales_invalidas',
        request_id: 'req-123',
      }),
    )
    expect(errorSpy).not.toHaveBeenCalled()
    warnSpy.mockRestore()
    errorSpy.mockRestore()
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

  it('rol retirado tras el login: cierra la sesión, muestra el aviso y no navega', async () => {
    loginMock.mockResolvedValue({ token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    meMock.mockResolvedValue({ usuario: 'cuenta_vieja', rol: null, rolRetirado: true })
    logoutMock.mockResolvedValue(undefined)
    const { iniciarSesion, error } = useLogin()

    const ok = await iniciarSesion({ usuario: 'cuenta_vieja', contrasena: 'secreto' })

    expect(ok).toBe(false)
    expect(logoutMock).toHaveBeenCalled()
    expect(useAuthStore().estaAutenticado).toBe(false)
    expect(useAuthStore().avisoCierre).toBeNull()
    expect(error.value).toBe(AVISO_ROL_RETIRADO)
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('rol retirado tras el login cierra la sesión local aunque /logout falle', async () => {
    loginMock.mockResolvedValue({ token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    meMock.mockResolvedValue({ usuario: 'cuenta_vieja', rol: null, rolRetirado: true })
    logoutMock.mockRejectedValue(new ApiError('sin cookie', 401))
    const { iniciarSesion, error } = useLogin()

    await iniciarSesion({ usuario: 'cuenta_vieja', contrasena: 'secreto' })

    expect(useAuthStore().estaAutenticado).toBe(false)
    expect(error.value).toBe(AVISO_ROL_RETIRADO)
    expect(pushMock).not.toHaveBeenCalled()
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

  it.each([new ApiError('sin red'), new ApiError('caído', 503)])(
    'si el servidor no confirmó el cierre, sale igual y lo avisa en el login (%s)',
    async (falla) => {
      logoutMock.mockRejectedValue(falla)
      useAuthStore().iniciarSesion('operador', { token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })

      await useLogin().cerrarSesion()

      expect(useAuthStore().estaAutenticado).toBe(false)
      expect(pushMock).toHaveBeenCalledWith({
        path: '/login',
        query: { aviso: 'cierre_sin_confirmar' },
      })
    },
  )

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

  it('loguea auth:login:ok como debug (con usuario, fuera de producción sin flag)', async () => {
    loginMock.mockResolvedValue({ token: 'jwt', expira_en: '2099-01-01T00:00:00Z' })
    localStorage.setItem('datamaq_debug', 'true')
    const debugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {})
    const { iniciarSesion } = useLogin()

    await iniciarSesion({ usuario: 'operador', contrasena: 'secreto' })

    expect(debugSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^\[datamaq\] /),
      'auth:login:ok',
      expect.objectContaining({ usuario: 'operador' }),
    )
    debugSpy.mockRestore()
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

    const ok = await iniciarSesion({ usuario: 'usuario@example.com', contrasena: 'secreto' })

    expect(ok).toBe(false)
    expect(useAuthStore().requiere2FA).toBe(true)
    expect(useAuthStore().mfaPendiente).toEqual({
      usuario: 'usuario@example.com',
      mfaToken: 'mfa-temp-token',
    })
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('verificarCodigo2FA completa el inicio de sesión y navega al dashboard', async () => {
    verificar2FAMock.mockResolvedValue({ token: 'jwt-final', expira_en: '2099-01-01T00:00:00Z' })
    const store = useAuthStore()
    store.setMfaPendiente('usuario@example.com', 'mfa-temp-token')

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

    const msg = await solicitarRecuperacion('usuario@example.com')
    expect(msg).toBe('Correo de recuperación enviado')
    expect(solicitarRecuperacionMock).toHaveBeenCalledWith({
      usuario: 'usuario@example.com',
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

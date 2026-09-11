import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, httpClient } from '@/core/http/client'
import {
  activar2FA,
  desactivar2FA,
  entrarComoInvitado,
  login,
  logout,
  obtenerUsuarioActual,
  restablecerContrasena,
  setup2FA,
  solicitarRecuperacionContrasena,
  verificar2FA,
} from '@/core/services/auth'

vi.mock('@/core/http/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/core/http/client')>()
  return {
    ...actual,
    httpClient: { post: vi.fn(), get: vi.fn() },
  }
})

const postMock = vi.mocked(httpClient.post)
const getMock = vi.mocked(httpClient.get)

describe('core/services/auth', () => {
  beforeEach(() => {
    postMock.mockReset()
    getMock.mockReset()
  })

  it('login exitoso llama al endpoint y valida la respuesta del contrato', async () => {
    postMock.mockResolvedValue({
      data: { token: 'jwt-token', expira_en: '2026-08-17T13:00:00Z' },
    } as never)

    const respuesta = await login({ usuario: 'operador@planta.local', contrasena: 'secreto' })

    expect(respuesta).toEqual({ token: 'jwt-token', expira_en: '2026-08-17T13:00:00Z' })
    expect(postMock).toHaveBeenCalledWith('/api/v1/auth/login', {
      usuario: 'operador@planta.local',
      contrasena: 'secreto',
    })
  })

  it('envía las credenciales tal cual (sin normalización cliente)', async () => {
    postMock.mockResolvedValue({
      data: { token: 't', expira_en: '2026-08-17T13:00:00Z' },
    } as never)

    await login({ usuario: '  Operador@PLANTA.LOCAL  ', contrasena: 'secreto' })

    expect(postMock).toHaveBeenCalledWith('/api/v1/auth/login', {
      usuario: '  Operador@PLANTA.LOCAL  ',
      contrasena: 'secreto',
    })
  })

  it('propaga ApiError 401 (credenciales inválidas)', async () => {
    postMock.mockRejectedValue(new ApiError('credenciales_invalidas', 401))
    await expect(login({ usuario: 'x', contrasena: 'y' })).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      message: 'credenciales_invalidas',
    })
  })

  it('propaga ApiError 403 (usuario inactivo)', async () => {
    postMock.mockRejectedValue(new ApiError('usuario_inactivo', 403))
    await expect(login({ usuario: 'x', contrasena: 'y' })).rejects.toMatchObject({
      name: 'ApiError',
      status: 403,
      message: 'usuario_inactivo',
    })
  })

  it('propaga ApiError 422 (validación)', async () => {
    postMock.mockRejectedValue(new ApiError('Datos de entrada inválidos', 422))
    await expect(login({ usuario: 'x', contrasena: 'y' })).rejects.toMatchObject({
      status: 422,
    })
  })

  it('propaga error de red sin status', async () => {
    postMock.mockRejectedValue(new ApiError('Error de red inesperado'))
    await expect(login({ usuario: 'x', contrasena: 'y' })).rejects.toMatchObject({
      status: undefined,
      message: 'Error de red inesperado',
    })
  })

  it('rechaza respuesta del backend con expira_en no parseable', async () => {
    postMock.mockResolvedValue({ data: { token: 't', expira_en: 'no-es-fecha' } } as never)
    await expect(login({ usuario: 'x', contrasena: 'y' })).rejects.toThrow()
  })

  it('logout llama al endpoint de cierre de sesión', async () => {
    postMock.mockResolvedValue({ data: {} } as never)
    await logout()
    expect(postMock).toHaveBeenCalledWith('/api/v1/auth/logout')
  })

  it('logout propaga errores del backend', async () => {
    postMock.mockRejectedValue(new ApiError('no autenticado', 401))
    await expect(logout()).rejects.toMatchObject({ status: 401 })
  })

  it('obtenerUsuarioActual llama GET /api/v1/auth/me y valida la respuesta', async () => {
    getMock.mockResolvedValue({ data: { usuario: 'operador', rol: 'operador' } } as never)

    const respuesta = await obtenerUsuarioActual()

    expect(respuesta).toEqual({ usuario: 'operador', rol: 'operador', totp_enabled: false })
    expect(getMock).toHaveBeenCalledWith('/api/v1/auth/me')
  })

  it('obtenerUsuarioActual rechaza rol inválido', async () => {
    getMock.mockResolvedValue({ data: { usuario: 'x', rol: 'rol_invalido' } } as never)
    await expect(obtenerUsuarioActual()).rejects.toThrow()
  })

  it('obtenerUsuarioActual propaga ApiError 401', async () => {
    getMock.mockRejectedValue(new ApiError('no_autenticado', 401))
    await expect(obtenerUsuarioActual()).rejects.toMatchObject({ status: 401 })
  })

  it('entrarComoInvitado llama POST /api/v1/auth/guest y valida la respuesta', async () => {
    postMock.mockResolvedValue({
      data: { token: 'jwt-invitado', expira_en: '2026-08-17T13:00:00Z' },
    } as never)

    const respuesta = await entrarComoInvitado()

    expect(respuesta).toEqual({ token: 'jwt-invitado', expira_en: '2026-08-17T13:00:00Z' })
    expect(postMock).toHaveBeenCalledWith('/api/v1/auth/guest')
  })

  it('entrarComoInvitado propaga ApiError 429', async () => {
    postMock.mockRejectedValue(new ApiError('Demasiados intentos, reintentá más tarde', 429))
    await expect(entrarComoInvitado()).rejects.toMatchObject({ status: 429 })
  })

  it('verificar2FA llama al endpoint con el código, token efímero y flag recordar_dispositivo', async () => {
    postMock.mockResolvedValue({
      data: { token: 'jwt-final', expira_en: '2026-08-17T13:00:00Z' },
    } as never)

    const res = await verificar2FA({
      mfa_token: 'token-mfa',
      codigo: '123456',
      recordar_dispositivo: true,
    })
    expect(res).toEqual({ token: 'jwt-final', expira_en: '2026-08-17T13:00:00Z' })
    expect(postMock).toHaveBeenCalledWith('/api/v1/auth/2fa/verificar', {
      mfa_token: 'token-mfa',
      codigo: '123456',
      recordar_dispositivo: true,
    })
  })

  it('setup2FA obtiene secreto, uri y códigos de respaldo', async () => {
    const mockSetup = {
      secret: 'JBSWY3DPEHPK3PXP',
      uri: 'otpauth://totp/DataMaq:user@datamaq.com.ar?secret=JBSWY3DPEHPK3PXP',
      qr_svg: '<svg></svg>',
      backup_codes: ['A1B2-C3D4'],
    }
    postMock.mockResolvedValue({ data: mockSetup } as never)

    const res = await setup2FA()
    expect(res).toEqual(mockSetup)
    expect(postMock).toHaveBeenCalledWith('/api/v1/auth/2fa/setup')
  })

  it('activar2FA envía código y códigos de respaldo', async () => {
    postMock.mockResolvedValue({ data: { exito: true, mensaje: 'OK' } } as never)

    const res = await activar2FA({
      secret: 'JBSWY3DPEHPK3PXP',
      codigo: '123456',
      backup_codes: ['A1B2-C3D4'],
    })
    expect(res.exito).toBe(true)
    expect(postMock).toHaveBeenCalledWith('/api/v1/auth/2fa/activar', {
      secret: 'JBSWY3DPEHPK3PXP',
      codigo: '123456',
      backup_codes: ['A1B2-C3D4'],
    })
  })

  it('desactivar2FA envía contraseña y código actual', async () => {
    postMock.mockResolvedValue({ data: { exito: true, mensaje: 'Desactivado' } } as never)

    const res = await desactivar2FA({
      contrasena: 'clave123',
      codigo: '654321',
    })
    expect(res.exito).toBe(true)
    expect(postMock).toHaveBeenCalledWith('/api/v1/auth/2fa/desactivar', {
      contrasena: 'clave123',
      codigo: '654321',
    })
  })

  it('solicitarRecuperacionContrasena envía el correo del usuario', async () => {
    postMock.mockResolvedValue({ data: { exito: true, mensaje: 'Enviado' } } as never)

    const res = await solicitarRecuperacionContrasena({ usuario: 'user@datamaq.com.ar' })
    expect(res.exito).toBe(true)
    expect(postMock).toHaveBeenCalledWith('/api/v1/auth/recuperar-contrasena', {
      usuario: 'user@datamaq.com.ar',
    })
  })

  it('restablecerContrasena envía el token y la nueva contraseña', async () => {
    postMock.mockResolvedValue({ data: { exito: true, mensaje: 'Restablecida' } } as never)

    const res = await restablecerContrasena({
      token: 'jwt-recuperacion',
      nueva_contrasena: 'NuevaClaveSegura2026!',
    })
    expect(res.exito).toBe(true)
    expect(postMock).toHaveBeenCalledWith('/api/v1/auth/restablecer-contrasena', {
      token: 'jwt-recuperacion',
      nueva_contrasena: 'NuevaClaveSegura2026!',
    })
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, httpClient } from '@/core/http/client'
import { entrarComoInvitado, login, logout, obtenerUsuarioActual } from '@/core/services/auth'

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

    expect(respuesta).toEqual({ usuario: 'operador', rol: 'operador' })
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
})

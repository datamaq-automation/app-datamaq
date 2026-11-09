import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { ApiError } from '@/core/http/client'
import { restaurarSesion } from '@/features/auth/services/restaurarSesion'
import { useAuthStore } from '@/features/auth/stores/authStore'

const { obtenerUsuarioActualMock, logoutMock } = vi.hoisted(() => ({
  obtenerUsuarioActualMock: vi.fn(),
  logoutMock: vi.fn(),
}))

vi.mock('@/core/services/auth', () => ({
  obtenerUsuarioActual: obtenerUsuarioActualMock,
  logout: logoutMock,
}))

describe('features/auth/services/restaurarSesion', () => {
  let pinia: ReturnType<typeof createPinia>

  beforeEach(() => {
    pinia = createPinia()
    setActivePinia(pinia)
    obtenerUsuarioActualMock.mockReset()
    logoutMock.mockReset()
    logoutMock.mockResolvedValue(undefined)
  })

  it('con rol retirado cierra la sesión en el backend y deja el aviso para /login', async () => {
    obtenerUsuarioActualMock.mockResolvedValue({
      usuario: 'cuenta_vieja',
      rol: null,
      rolRetirado: true,
    })

    await restaurarSesion(pinia)

    expect(logoutMock).toHaveBeenCalledOnce()
    expect(useAuthStore(pinia).estaAutenticado).toBe(false)
    expect(useAuthStore(pinia).avisoCierre).toBe('rol_retirado')
  })

  it('restaura sesión con usuario y rol cuando /me responde 200', async () => {
    obtenerUsuarioActualMock.mockResolvedValue({
      usuario: 'operador@planta.local',
      rol: 'operador',
    })

    await restaurarSesion(pinia)

    expect(obtenerUsuarioActualMock).toHaveBeenCalledOnce()
    expect(useAuthStore(pinia).usuario).toBe('operador@planta.local')
    expect(useAuthStore(pinia).rol).toBe('operador')
    expect(useAuthStore(pinia).estaAutenticado).toBe(true)
  })

  it('restaura sesión con rol superadmin', async () => {
    obtenerUsuarioActualMock.mockResolvedValue({ usuario: 'superadmin', rol: 'superadmin' })

    await restaurarSesion(pinia)

    expect(useAuthStore(pinia).rol).toBe('superadmin')
  })

  it('queda anónima cuando /me rechaza (401)', async () => {
    obtenerUsuarioActualMock.mockRejectedValue(new ApiError('no autorizado', 401))

    await restaurarSesion(pinia)

    expect(useAuthStore(pinia).estaAutenticado).toBe(false)
    expect(useAuthStore(pinia).usuario).toBeNull()
  })

  it('loguea auth:restauracion:anonimo (debug) cuando /me rechaza', async () => {
    obtenerUsuarioActualMock.mockRejectedValue(new ApiError('no autorizado', 401))
    localStorage.setItem('datamaq_debug', 'true')
    const debugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {})

    await restaurarSesion(pinia)

    expect(debugSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^\[datamaq\] /),
      'auth:restauracion:anonimo',
      { version: 'dev' },
    )
    debugSpy.mockRestore()
    localStorage.removeItem('datamaq_debug')
  })

  it('queda anónima y loguea auth:restauracion:error cuando /me responde 404', async () => {
    obtenerUsuarioActualMock.mockRejectedValue(new ApiError('Not Found', 404))
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    await restaurarSesion(pinia)

    expect(useAuthStore(pinia).estaAutenticado).toBe(false)
    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^\[datamaq\] /),
      'auth:restauracion:error',
      {
        version: 'dev',
        status: 404,
        detalle: 'Not Found',
      },
    )
    errorSpy.mockRestore()
  })

  it('loguea auth:restauracion:error con mensaje genérico y request_id ante 500', async () => {
    obtenerUsuarioActualMock.mockRejectedValue(
      new ApiError('Ocurrió un error en el servidor', 500, undefined, 'req-123'),
    )
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    await restaurarSesion(pinia)

    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^\[datamaq\] /),
      'auth:restauracion:error',
      {
        version: 'dev',
        status: 500,
        detalle: 'Ocurrió un error en el servidor',
        request_id: 'req-123',
      },
    )
    errorSpy.mockRestore()
  })

  it('loguea auth:restauracion:error ante error de red', async () => {
    obtenerUsuarioActualMock.mockRejectedValue(new Error('Network Error'))
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    await restaurarSesion(pinia)

    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^\[datamaq\] /),
      'auth:restauracion:error',
      {
        version: 'dev',
        detalle: 'Network Error',
      },
    )
    errorSpy.mockRestore()
  })
})

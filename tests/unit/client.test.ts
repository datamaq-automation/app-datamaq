import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError, httpClient } from '@/core/http/client'
import { SESION_STORAGE_KEY } from '@/shared/config/constants'

function sesionEnStorage(): void {
  localStorage.setItem(
    SESION_STORAGE_KEY,
    JSON.stringify({ token: 'jwt-abc', usuario: 'operador', expiraEnMs: 0 }),
  )
}

describe('core/http/client', () => {
  it('ApiError expone name y status', () => {
    const err = new ApiError('mensaje', 404)
    expect(err).toBeInstanceOf(Error)
    expect(err.name).toBe('ApiError')
    expect(err.status).toBe(404)
    expect(err.message).toBe('mensaje')
  })

  it('ApiError sin status deja status undefined', () => {
    const err = new ApiError('mensaje')
    expect(err.status).toBeUndefined()
  })

  it('httpClient tiene baseURL y timeout configurados', () => {
    expect(httpClient.defaults.timeout).toBeGreaterThan(0)
    expect(typeof httpClient.defaults.baseURL).toBe('string')
  })

  it('el interceptor traduce detail del backend a ApiError', async () => {
    const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
    expect(manejador).toBeDefined()
    const error = { response: { status: 422, data: { detail: 'no válido' } }, message: 'x' }
    await expect(manejador?.(error)).rejects.toMatchObject({
      name: 'ApiError',
      message: 'no válido',
      status: 422,
    })
  })

  it('el interceptor usa error.message sin detail', async () => {
    const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
    const error = { response: { status: 500, data: {} }, message: 'fallo red' }
    await expect(manejador?.(error)).rejects.toMatchObject({
      message: 'fallo red',
      status: 500,
    })
  })

  it('el interceptor deja status undefined sin response', async () => {
    const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
    const error = { message: 'sin red' }
    await expect(manejador?.(error)).rejects.toMatchObject({
      message: 'sin red',
      status: undefined,
    })
  })

  describe('interceptor de request', () => {
    beforeEach(() => {
      localStorage.clear()
    })

    it('inyecta Authorization Bearer con sesión', () => {
      sesionEnStorage()
      const handler = httpClient.interceptors.request.handlers?.[0]?.fulfilled
      expect(handler).toBeDefined()
      const setMock = vi.fn()
      const config = { headers: { set: setMock } }
      handler?.(config as never)
      expect(setMock).toHaveBeenCalledWith('Authorization', 'Bearer jwt-abc')
    })

    it('no inyecta header sin sesión', () => {
      const handler = httpClient.interceptors.request.handlers?.[0]?.fulfilled
      expect(handler).toBeDefined()
      const setMock = vi.fn()
      const config = { headers: { set: setMock } }
      handler?.(config as never)
      expect(setMock).not.toHaveBeenCalled()
    })
  })

  describe('interceptor de response (401 y 422)', () => {
    beforeEach(() => {
      localStorage.clear()
    })

    it('limpia sesión y emite auth:unauthorized ante 401', async () => {
      sesionEnStorage()
      const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
      const dispatchMock = vi.spyOn(window, 'dispatchEvent').mockImplementation(() => true)
      const error = {
        response: { status: 401, data: { detail: 'credenciales_invalidas' } },
        message: 'x',
      }

      await expect(manejador?.(error)).rejects.toMatchObject({
        name: 'ApiError',
        status: 401,
        message: 'credenciales_invalidas',
      })
      expect(localStorage.getItem(SESION_STORAGE_KEY)).toBeNull()
      expect(dispatchMock).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'auth:unauthorized' }),
      )
      dispatchMock.mockRestore()
    })

    it('normaliza detail array (422) a mensaje genérico', async () => {
      const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
      const error = {
        response: {
          status: 422,
          data: {
            detail: [{ type: 'missing', loc: ['body'], msg: 'Field required', input: null }],
          },
        },
        message: 'x',
      }

      await expect(manejador?.(error)).rejects.toMatchObject({
        name: 'ApiError',
        status: 422,
        message: 'Datos de entrada inválidos',
      })
    })
  })
})

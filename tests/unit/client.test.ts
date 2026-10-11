import { describe, expect, it, vi } from 'vitest'

import { ApiError, httpClient } from '@/core/http/client'

describe('core/http/client', () => {
  it('ApiError expone name, status, retryAfterSegundos y requestId', () => {
    const err = new ApiError('mensaje', 404)
    expect(err).toBeInstanceOf(Error)
    expect(err.name).toBe('ApiError')
    expect(err.status).toBe(404)
    expect(err.message).toBe('mensaje')
    expect(err.retryAfterSegundos).toBeUndefined()
    expect(err.requestId).toBeUndefined()
  })

  it('ApiError sin status deja status undefined', () => {
    const err = new ApiError('mensaje')
    expect(err.status).toBeUndefined()
  })

  it('un 422 con detail de validación conserva campo y mensaje de cada error en detalles', async () => {
    const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
    const error = {
      response: {
        status: 422,
        data: {
          detail: [
            {
              loc: ['body', 'code_challenge'],
              msg: 'String should have at least 43 characters',
              type: 'string_too_short',
            },
          ],
        },
      },
      message: 'x',
    }
    const err = await manejador?.(error).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err.message).toBe('Datos de entrada inválidos')
    expect(err.detalles).toEqual([
      { campo: 'body.code_challenge', mensaje: 'String should have at least 43 characters' },
    ])
  })

  it('httpClient tiene baseURL y timeout configurados', () => {
    expect(httpClient.defaults.timeout).toBeGreaterThan(0)
    expect(typeof httpClient.defaults.baseURL).toBe('string')
  })

  it('el interceptor traduce detail del backend a ApiError', async () => {
    const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
    expect(manejador).toBeDefined()
    const error = {
      response: { status: 404, data: { detail: 'maquina_no_encontrada' } },
      message: 'x',
    }
    await expect(manejador?.(error)).rejects.toMatchObject({
      name: 'ApiError',
      message: 'No se encontró la máquina.',
      codigo: 'maquina_no_encontrada',
      status: 404,
    })
  })

  it('conserva el código en ApiError.codigo y muestra el texto traducido en message', async () => {
    const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
    const error = { response: { status: 403, data: { detail: 'forbidden' } }, message: 'x' }
    const err = await manejador?.(error).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err.codigo).toBe('forbidden')
    expect(err.message).toBe('No tenés permiso para realizar esta acción.')
  })

  it('un texto técnico del backend nunca llega a message: va el genérico por status', async () => {
    const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
    const error = {
      response: {
        status: 503,
        data: { detail: 'cambio_contrasena_no_disponible: falta OTP_HMAC_KEY' },
      },
      message: 'x',
    }
    const err = await manejador?.(error).catch((e: unknown) => e)
    expect(err.message).toBe('Ocurrió un error en el servidor')
    expect(err.message).not.toContain('OTP_HMAC_KEY')
    expect(err.codigo).toBeUndefined()
  })

  it('ante timeout (ECONNABORTED) usa el mensaje de timeout, no el de Axios', async () => {
    const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
    const error = { code: 'ECONNABORTED', message: 'timeout of 10000ms exceeded' }
    const err = await manejador?.(error).catch((e: unknown) => e)
    expect(err.message).toBe(
      'No pudimos cargar los datos a tiempo. Verificá tu conexión e intentá de nuevo.',
    )
  })

  it('usa mensaje genérico ante 500 sin detail', async () => {
    const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
    const error = { response: { status: 500, data: {} }, message: 'Request failed' }
    await expect(manejador?.(error)).rejects.toMatchObject({
      message: 'Ocurrió un error en el servidor',
      status: 500,
    })
  })

  it('el interceptor traduce a mensaje amigable cuando no hay response (sin red)', async () => {
    const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
    const error = { message: 'sin red' }
    await expect(manejador?.(error)).rejects.toMatchObject({
      message: 'No pudimos conectar con el servidor. Verificá tu conexión e intentá de nuevo.',
      status: undefined,
    })
  })

  it('el interceptor traduce timeouts de Axios a mensaje amigable', async () => {
    const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
    const error = { message: 'timeout of 10000ms exceeded', code: 'ECONNABORTED' }
    await expect(manejador?.(error)).rejects.toMatchObject({
      message: 'No pudimos cargar los datos a tiempo. Verificá tu conexión e intentá de nuevo.',
      status: undefined,
    })
  })

  describe('interceptor de response (401, 429, 500)', () => {
    it('emite auth:unauthorized ante 401 sin tocar storage', async () => {
      const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
      const dispatchMock = vi.spyOn(window, 'dispatchEvent').mockImplementation(() => true)
      const error = {
        response: { status: 401, data: { detail: 'credenciales_invalidas' } },
        message: 'x',
      }

      await expect(manejador?.(error)).rejects.toMatchObject({
        name: 'ApiError',
        status: 401,
        message: 'Usuario o contraseña incorrectos.',
        codigo: 'credenciales_invalidas',
      })
      expect(dispatchMock).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'auth:unauthorized' }),
      )
      dispatchMock.mockRestore()
    })

    it('no emite auth:unauthorized ante 401 del login', async () => {
      const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
      const dispatchMock = vi.spyOn(window, 'dispatchEvent').mockImplementation(() => true)
      const error = {
        config: { url: '/api/v1/auth/login', method: 'post' },
        response: { status: 401, data: { detail: 'credenciales_invalidas' } },
        message: 'x',
      }

      await expect(manejador?.(error)).rejects.toMatchObject({ status: 401 })
      expect(dispatchMock).not.toHaveBeenCalled()
      dispatchMock.mockRestore()
    })

    it('no emite auth:unauthorized si la contraseña actual es incorrecta (sesión viva)', async () => {
      const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
      const dispatchMock = vi.spyOn(window, 'dispatchEvent').mockImplementation(() => true)
      const error = {
        config: { url: '/api/v1/auth/request-password-change-code', method: 'patch' },
        response: { status: 401, data: { detail: 'credenciales_invalidas' } },
        message: 'x',
      }

      await expect(manejador?.(error)).rejects.toMatchObject({ status: 401 })
      expect(dispatchMock).not.toHaveBeenCalled()
      dispatchMock.mockRestore()
    })

    it('sí emite auth:unauthorized si el token del cambio de contraseña venció', async () => {
      const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
      const dispatchMock = vi.spyOn(window, 'dispatchEvent').mockImplementation(() => true)
      const error = {
        config: { url: '/api/v1/auth/confirm-password-change', method: 'patch' },
        response: { status: 401, data: { detail: 'token_expirado' } },
        message: 'x',
      }

      await expect(manejador?.(error)).rejects.toMatchObject({ status: 401 })
      expect(dispatchMock).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'auth:unauthorized' }),
      )
      dispatchMock.mockRestore()
    })

    it('usa `mensaje` del cuerpo como texto del error si no hay `detail`', async () => {
      const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
      const error = {
        config: { url: '/api/v1/auth/confirm-password-change', method: 'patch' },
        response: { status: 400, data: { error: 'ValidationError', mensaje: 'contrasena_debil' } },
        message: 'Request failed with status code 400',
      }

      await expect(manejador?.(error)).rejects.toMatchObject({
        status: 400,
        message: 'La contraseña no cumple con los requisitos de seguridad.',
        codigo: 'contrasena_debil',
      })
    })

    it('no emite auth:unauthorized ante 401 del endpoint guest', async () => {
      const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
      const dispatchMock = vi.spyOn(window, 'dispatchEvent').mockImplementation(() => true)
      const error = {
        config: { url: '/api/v1/auth/guest', method: 'post' },
        response: { status: 401, data: { detail: 'limite_alcanzado' } },
        message: 'x',
      }

      await expect(manejador?.(error)).rejects.toMatchObject({ status: 401 })
      expect(dispatchMock).not.toHaveBeenCalled()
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

    it('expone retryAfterSegundos ante 429 con header Retry-After', async () => {
      const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
      const error = {
        response: {
          status: 429,
          data: { detail: 'Demasiados intentos, reintentá más tarde' },
          headers: { 'retry-after': '60' },
        },
        message: 'x',
      }

      await expect(manejador?.(error)).rejects.toMatchObject({
        name: 'ApiError',
        status: 429,
        message: 'Demasiadas solicitudes. Esperá unos minutos y volvé a intentar.',
        retryAfterSegundos: 60,
      })
    })

    it('deja retryAfterSegundos undefined si Retry-After no es numérico', async () => {
      const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
      const error = {
        response: {
          status: 429,
          data: { detail: 'lento' },
          headers: { 'retry-after': 'no-numero' },
        },
        message: 'x',
      }

      await expect(manejador?.(error)).rejects.toMatchObject({
        status: 429,
        retryAfterSegundos: undefined,
      })
    })

    it('expone requestId ante 500 con header X-Request-ID', async () => {
      const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
      const error = {
        response: {
          status: 500,
          data: {},
          headers: { 'x-request-id': 'req-123' },
        },
        message: 'x',
      }

      await expect(manejador?.(error)).rejects.toMatchObject({
        status: 500,
        message: 'Ocurrió un error en el servidor',
        requestId: 'req-123',
      })
    })

    it('loguea http:error con contexto del endpoint', async () => {
      const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const error = {
        config: { url: '/api/v1/auth/guest', method: 'post' },
        response: { status: 404, data: { detail: 'no encontrado' } },
        message: 'x',
      }

      await expect(manejador?.(error)).rejects.toMatchObject({ status: 404 })

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringMatching(/^\[datamaq\] /),
        'http:error',
        expect.objectContaining({
          endpoint: '/api/v1/auth/guest',
          metodo: 'post',
          status: 404,
          detalle: 'No se encontró el recurso solicitado.',
          baseURL: httpClient.defaults.baseURL,
        }),
      )
      consoleSpy.mockRestore()
    })

    it('no emite http:error si /auth/me responde 401 (probe anónimo esperado)', async () => {
      const manejador = httpClient.interceptors.response?.handlers?.[0]?.rejected
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const error = {
        config: { url: '/api/v1/auth/me', method: 'get' },
        response: { status: 401, data: { detail: 'credenciales_invalidas' } },
        message: 'Request failed with status code 401',
      }

      await expect(manejador?.(error)).rejects.toMatchObject({ status: 401 })

      expect(consoleSpy).not.toHaveBeenCalled()
      consoleSpy.mockRestore()
    })
  })
})

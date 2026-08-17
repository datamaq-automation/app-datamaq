import { ApiError, httpClient } from '@/core/http/client'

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
})

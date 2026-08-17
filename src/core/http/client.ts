import axios, { AxiosError, type AxiosInstance } from 'axios'

import { API_URL, HTTP_TIMEOUT_MS } from '@/shared/config/constants'

export class ApiError extends Error {
  readonly status: number | undefined

  constructor(message: string, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

export const httpClient: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: HTTP_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json' },
})

httpClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status
    const data = error.response?.data
    const detail = esObjeto(data) && typeof data['detail'] === 'string' ? data['detail'] : undefined
    const message = detail ?? error.message ?? 'Error de red inesperado'
    return Promise.reject(new ApiError(message, status))
  },
)

import axios, { AxiosError, type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'

import { API_URL, HTTP_TIMEOUT_MS, SESION_STORAGE_KEY } from '@/shared/config/constants'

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

function leerToken(): string | null {
  const crudo = localStorage.getItem(SESION_STORAGE_KEY)
  if (!crudo) return null
  try {
    const parsed: unknown = JSON.parse(crudo)
    const token = esObjeto(parsed) ? parsed['token'] : undefined
    return typeof token === 'string' ? token : null
  } catch {
    return null
  }
}

export const httpClient: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: HTTP_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json' },
})

httpClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = leerToken()
  if (token) config.headers.set('Authorization', `Bearer ${token}`)
  return config
})

httpClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status
    const data = error.response?.data

    if (status === 401) {
      localStorage.removeItem(SESION_STORAGE_KEY)
      window.dispatchEvent(new CustomEvent('auth:unauthorized'))
    }

    let message: string
    if (esObjeto(data) && typeof data['detail'] === 'string') {
      message = data['detail']
    } else if (status === 422) {
      message = 'Datos de entrada inválidos'
    } else {
      message = error.message ?? 'Error de red inesperado'
    }

    return Promise.reject(new ApiError(message, status))
  },
)

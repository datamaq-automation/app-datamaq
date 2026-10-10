import axios, { AxiosError, type AxiosInstance } from 'axios'

import { API_URL, HTTP_TIMEOUT_MS } from '@/shared/config/constants'
import { logError } from '@/shared/utils/logger'

export class ApiError extends Error {
  readonly status: number | undefined
  readonly retryAfterSegundos: number | undefined
  readonly requestId: string | undefined

  constructor(message: string, status?: number, retryAfterSegundos?: number, requestId?: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.retryAfterSegundos = retryAfterSegundos
    this.requestId = requestId
  }
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function encabezado(headers: unknown, nombre: string): string | undefined {
  if (!esObjeto(headers)) return undefined
  const valor = headers[nombre]
  return typeof valor === 'string' ? valor : undefined
}

function segundosDeRetryAfter(valor: string | undefined): number | undefined {
  if (valor === undefined) return undefined
  const n = Number(valor)
  return Number.isFinite(n) && n >= 0 ? n : undefined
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
    const headers = error.response?.headers

    if (status === 401) {
      const url = error.config?.url ?? ''
      const esEndpointAuth = url === '/api/v1/auth/login' || url === '/api/v1/auth/guest'
      // Contraseña actual incorrecta: la sesión sigue vigente, no hay que cerrarla.
      const esContrasenaActualIncorrecta =
        url === '/api/v1/auth/request-password-change-code' &&
        esObjeto(data) &&
        data['detail'] === 'credenciales_invalidas'
      if (!esEndpointAuth && !esContrasenaActualIncorrecta) {
        window.dispatchEvent(new CustomEvent('auth:unauthorized'))
      }
    }

    const retryAfterSegundos = segundosDeRetryAfter(encabezado(headers, 'retry-after'))
    const requestId = encabezado(headers, 'x-request-id')

    let message: string
    if (esObjeto(data) && typeof data['detail'] === 'string') {
      message = data['detail']
    } else if (esObjeto(data) && typeof data['mensaje'] === 'string') {
      // Algunos errores de dominio (p. ej. ValidationError) traen el código en `mensaje`.
      message = data['mensaje']
    } else if (status === 422) {
      message = 'Datos de entrada inválidos'
    } else if (status !== undefined && status >= 500) {
      message = 'Ocurrió un error en el servidor'
    } else if (error.code === 'ECONNABORTED') {
      message = 'No pudimos cargar los datos a tiempo. Verificá tu conexión e intentá de nuevo.'
    } else if (status === undefined) {
      message = 'No pudimos conectar con el servidor. Verificá tu conexión e intentá de nuevo.'
    } else {
      message = error.message ?? 'Error de red inesperado'
    }

    const esProbeAuthMe401 = status === 401 && Boolean(error.config?.url?.includes('/auth/me'))

    if (!esProbeAuthMe401) {
      logError('http:error', {
        baseURL: httpClient.defaults.baseURL,
        endpoint: error.config?.url,
        metodo: error.config?.method,
        status,
        detalle: message,
        request_id: requestId,
        retry_after: retryAfterSegundos,
      })
    }

    return Promise.reject(new ApiError(message, status, retryAfterSegundos, requestId))
  },
)

import axios, { AxiosError, type AxiosInstance } from 'axios'

import { API_URL, HTTP_TIMEOUT_MS } from '@/shared/config/constants'
import { logDebug, logError } from '@/shared/utils/logger'

import {
  MENSAJE_TIMEOUT,
  mensajeGenericoPorStatus,
  traducirErrorBackend,
} from '@/core/http/errores'

/** Error de validación de un campo (422 de FastAPI): `campo` es la ruta de `loc`, p. ej. `body.code_challenge`. */
export interface DetalleValidacion {
  campo: string
  mensaje: string
}

export class ApiError extends Error {
  readonly status: number | undefined
  readonly retryAfterSegundos: number | undefined
  readonly requestId: string | undefined
  /** Código del backend (p. ej. `credenciales_invalidas`). Para comprobaciones programáticas. */
  readonly codigo: string | undefined
  /** Campos rechazados por validación (422). Vacío o undefined en el resto de los casos. */
  readonly detalles: DetalleValidacion[] | undefined

  /** `message` es el texto para el usuario; las comparaciones programáticas usan `codigo`. */
  constructor(
    message: string,
    status?: number,
    retryAfterSegundos?: number,
    requestId?: string,
    codigo?: string,
    detalles?: DetalleValidacion[],
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.retryAfterSegundos = retryAfterSegundos
    this.requestId = requestId
    this.codigo = codigo
    this.detalles = detalles
  }
}

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

/** Extrae `detail[]` de un 422 de FastAPI (`{loc, msg}`). Ignora ítems mal formados. */
function detallesDeValidacion(detail: unknown): DetalleValidacion[] | undefined {
  if (!Array.isArray(detail)) return undefined
  const detalles = detail.flatMap((item): DetalleValidacion[] => {
    if (!esObjeto(item) || typeof item['msg'] !== 'string') return []
    const loc = Array.isArray(item['loc']) ? item['loc'].map(String).join('.') : ''
    return [{ campo: loc, mensaje: item['msg'] }]
  })
  return detalles.length > 0 ? detalles : undefined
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
      const esEndpointAuth = url === '/api/v1/auth/login'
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

    // `detail` (HTTPException) o `mensaje` (errores de dominio): ambos pasan por el catálogo.
    const textoBackend = esObjeto(data)
      ? [data['detail'], data['mensaje']].find(
          (valor): valor is string => typeof valor === 'string',
        )
      : undefined
    const traducido =
      textoBackend !== undefined ? traducirErrorBackend(textoBackend, status) : undefined
    const message =
      traducido?.mensaje ??
      (error.code === 'ECONNABORTED' ? MENSAJE_TIMEOUT : mensajeGenericoPorStatus(status))
    const codigo = traducido?.codigo
    const detalles =
      status === 422 && esObjeto(data) ? detallesDeValidacion(data['detail']) : undefined

    const esProbeAuthMe401 = status === 401 && Boolean(error.config?.url?.includes('/auth/me'))

    const metadatos = {
      baseURL: httpClient.defaults.baseURL,
      endpoint: error.config?.url,
      metodo: error.config?.method,
      status,
      detalle: message,
      campos: detalles,
      request_id: requestId,
      retry_after: retryAfterSegundos,
    }
    // 401 de /auth/me: sonda de sesión. Es normal al abrir la app sin sesión, así que va como
    // debug (visible con `<marca>_debug=true`); el fallo tras el login lo reporta `auth:me:fallo`.
    if (esProbeAuthMe401) {
      logDebug('http:probe', metadatos)
    } else {
      logError('http:error', metadatos)
    }

    return Promise.reject(
      new ApiError(message, status, retryAfterSegundos, requestId, codigo, detalles),
    )
  },
)

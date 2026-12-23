import axios, { AxiosError, type AxiosInstance, type GenericAbortSignal } from 'axios'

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

/** Endpoints públicos o de autenticación exentos del bloqueo y cancelación por expiración de sesión. */
export const ENDPOINTS_EXENTOS_SESION: readonly string[] = [
  '/api/v1/auth/login',
  '/api/v1/auth/logout',
  '/api/v1/auth/2fa/verificar',
  '/api/v1/auth/recuperar-contrasena',
  '/api/v1/auth/restablecer-contrasena',
]

export function esEndpointExento(url: string | undefined): boolean {
  if (!url) return false
  const path = (url.split('?')[0] ?? '').split('#')[0] ?? ''
  return ENDPOINTS_EXENTOS_SESION.some((ep) => path === ep || path.endsWith(ep))
}

let sesionExpirada = false
let sesionAbortController = new AbortController()

export function estaSesionExpirada(): boolean {
  return sesionExpirada
}

export function obtenerSenalSesion(): AbortSignal {
  return sesionAbortController.signal
}

export function resetearControlSesion(): void {
  sesionExpirada = false
  sesionAbortController = new AbortController()
}

export function abortarPeticionesPorSesionExpirada(): void {
  if (sesionExpirada) return
  sesionExpirada = true
  sesionAbortController.abort()
}

function vincularSenales(
  senalA?: GenericAbortSignal | null,
  senalB?: AbortSignal | null,
): GenericAbortSignal | undefined {
  if (!senalA) return senalB ?? undefined
  if (!senalB) return senalA
  if (senalA.aborted || senalB.aborted) {
    const controller = new AbortController()
    controller.abort()
    return controller.signal
  }
  const controller = new AbortController()
  senalA.addEventListener?.('abort', () => controller.abort(), { once: true })
  senalB.addEventListener('abort', () => controller.abort(), { once: true })
  return controller.signal
}

export const httpClient: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: HTTP_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json' },
})

httpClient.interceptors.request.use(
  (config) => {
    const url = config.url ?? ''
    const exento = esEndpointExento(url)

    if (sesionExpirada && !exento) {
      return Promise.reject(new ApiError('Tu sesión venció. Volvé a iniciar sesión.', 401))
    }

    if (!exento) {
      config.signal = vincularSenales(config.signal, sesionAbortController.signal)
    }

    return config
  },
  (error: unknown) => Promise.reject(error),
)

httpClient.interceptors.response.use(
  (response) => {
    const urlLimpia = (response.config.url ?? '').split('?')[0] ?? ''
    if (urlLimpia.endsWith('/api/v1/auth/login')) {
      resetearControlSesion()
    }
    return response
  },
  (error: AxiosError | Error) => {
    if (axios.isCancel(error)) {
      const errAxios = error as AxiosError
      logDebug('http:cancelado', {
        endpoint: errAxios.config?.url,
        metodo: errAxios.config?.method,
      })
      return Promise.reject(error)
    }

    if (error instanceof ApiError) {
      return Promise.reject(error)
    }

    const axiosError = error as AxiosError
    const status = axiosError.response?.status
    const data = axiosError.response?.data
    const headers = axiosError.response?.headers

    if (status === 401) {
      const url = (axiosError.config?.url ?? '').split('?')[0] ?? ''
      const esEndpointAuth = url.endsWith('/api/v1/auth/login')
      const esSondaLogout = url.endsWith('/api/v1/auth/logout')
      // Contraseña actual incorrecta: la sesión sigue vigente, no hay que cerrarla.
      const esContrasenaActualIncorrecta =
        url.endsWith('/api/v1/auth/request-password-change-code') &&
        esObjeto(data) &&
        data['detail'] === 'credenciales_invalidas'

      if (!esEndpointAuth && !esSondaLogout && !esContrasenaActualIncorrecta) {
        if (!sesionExpirada) {
          abortarPeticionesPorSesionExpirada()
          window.dispatchEvent(
            new CustomEvent('auth:unauthorized', { detail: { motivo: 'sesion_expirada' } }),
          )
        }
      }
    }

    // Entre orígenes el navegador puede ocultar `Retry-After`: algunos 429 repiten los segundos en el cuerpo.
    const segundosDelCuerpo =
      status === 429 && esObjeto(data) && typeof data['segundos'] === 'number'
        ? data['segundos']
        : undefined
    const retryAfterSegundos =
      segundosDeRetryAfter(encabezado(headers, 'retry-after')) ?? segundosDelCuerpo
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
      (axiosError.code === 'ECONNABORTED' ? MENSAJE_TIMEOUT : mensajeGenericoPorStatus(status))
    const codigo = traducido?.codigo
    const detalles =
      status === 422 && esObjeto(data) ? detallesDeValidacion(data['detail']) : undefined

    const esProbeAuthMe401 = status === 401 && Boolean(axiosError.config?.url?.includes('/auth/me'))

    const metadatos = {
      baseURL: httpClient.defaults.baseURL,
      endpoint: axiosError.config?.url,
      metodo: axiosError.config?.method,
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

/** Constantes públicas de configuración de UI e integración. */

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'
export const WS_URL = import.meta.env.VITE_WS_URL ?? 'ws://localhost:8000/ws/live'

export const HTTP_TIMEOUT_MS = 10_000

/** Límites verificados contra el backend datamaq-telemetry. */
export const LIMIT_TELEMETRIA_MAX = 1000
export const LIMIT_ALERTAS_MAX = 500
export const LIMIT_TELEMETRIA_DEFAULT = 100
export const LIMIT_ALERTAS_DEFAULT = 100

/** Backoff exponencial de reconexión WebSocket. */
export const RECONNECT_BASE_MS = 1_000
export const RECONNECT_MAX_MS = 30_000

/** Ventanas por defecto de los históricos. */
export const HORAS_HISTORICO_DEFAULT = 24
export const DIAS_HISTORICO_DEFAULT = 7

/** Claves de persistencia local (sin secretos). */
export const SESION_STORAGE_KEY = 'datamaq.sesion'
export const TEMA_STORAGE_KEY = 'datamaq.tema'

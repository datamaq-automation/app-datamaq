/** Constantes públicas de configuración de UI e integración. */
import { MARCA } from '@/shared/config/marca'

/** Sitio institucional de marca (flujo bidireccional sitio ⇄ app, FR-08). Depende del build de
 * marca (VITE_MARCA): datamaq.com.ar en el build comercial, cybersyn.com.ar en el político. */
export const SITIO_URL = MARCA.sitioUrl

/** Marco legal y de privacidad institucional (Ley 25.326 / ISO 27001). */
export const LEGAL_URL = `${SITIO_URL}/legal`
export const TERMINOS_URL = `${SITIO_URL}/legal#terminos`
export const PRIVACIDAD_URL = `${SITIO_URL}/legal#privacidad`
export const CONTACTO_PRIVACIDAD_EMAIL = MARCA.emailPrivacidad

export const API_URL = import.meta.env.VITE_API_URL ?? ''
export const WS_URL = import.meta.env.VITE_WS_URL ?? '/ws/live'

export const HTTP_TIMEOUT_MS = 10_000

/** Límites verificados contra el backend datamaq-telemetry. */
export const LIMIT_TELEMETRIA_MAX = 1000
export const LIMIT_ALERTAS_MAX = 500
export const LIMIT_TELEMETRIA_DEFAULT = 100
export const LIMIT_ALERTAS_DEFAULT = 100

/** Backoff exponencial de reconexión WebSocket. */
export const RECONNECT_BASE_MS = 1_000
export const RECONNECT_MAX_MS = 30_000

/** Código de cierre con el que el backend rechaza un token inválido/expirado en /ws/live. */
export const WS_CLOSE_TOKEN_INVALIDO = 4401

/** Edad a partir de la cual la última lectura se considera obsoleta (sin datos en vivo). */
export const EDAD_LECTURA_OBSOLETA_MS = 30_000
/** Intervalo del reloj interno que refresca la edad de lectura en pantalla. */
export const EDAD_LECTURA_TICK_MS = 1_000
/** Intervalo de fallback polling cuando el WebSocket está desconectado. */
export const FALLBACK_POLL_INTERVAL_MS = 30_000

/** Ventanas por defecto de los históricos. */
export const HORAS_HISTORICO_DEFAULT = 24
export const DIAS_HISTORICO_DEFAULT = 7
/** Ventana amplia para el histograma de distribución de consumo (intenta cubrir ambos regímenes: parada y marcha). */
export const HORAS_HISTOGRAMA_DEFAULT = 168

/** Claves de persistencia local (sin secretos). */
export const TEMA_STORAGE_KEY = 'datamaq.tema'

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

export const URL_WHATSAPP_SOPORTE = 'https://wa.me/541156297160'

export const API_URL = import.meta.env.VITE_API_URL ?? ''
export const WS_URL = import.meta.env.VITE_WS_URL ?? '/ws/live'

/** Determina si una URL es absoluta (empieza con http:// o https://). */
export function esUrlAbsoluta(url?: string | null): boolean {
  if (!url) return false
  const limpia = url.trim().toLowerCase()
  return limpia.startsWith('http://') || limpia.startsWith('https://')
}

/**
 * Resuelve la URL pública absoluta del servidor MCP (Issue #67).
 *
 * Resolución:
 * 1. VITE_MCP_URL si está definida y es absoluta.
 * 2. `${VITE_API_URL}/mcp/` SOLO si VITE_API_URL es absoluta (empieza con http).
 * 3. Si ninguna es absoluta, retorna null (nunca una ruta relativa).
 */
export function resolverMcpUrl(
  mcpUrl: string | undefined = import.meta.env.VITE_MCP_URL,
  apiUrl: string | undefined = import.meta.env.VITE_API_URL,
): string | null {
  const mcpLimpia = mcpUrl?.trim()
  if (mcpLimpia && esUrlAbsoluta(mcpLimpia)) {
    return mcpLimpia
  }

  const apiLimpia = apiUrl?.trim()
  if (apiLimpia && esUrlAbsoluta(apiLimpia)) {
    const base = apiLimpia.replace(/\/+$/, '')
    return `${base}/mcp/`
  }

  return null
}

export const MCP_URL = resolverMcpUrl()

export const HTTP_TIMEOUT_MS = 10_000

/** Límites verificados contra el backend datamaq-telemetry. */
export const LIMIT_TELEMETRIA_MAX = 1000
export const LIMIT_ALERTAS_MAX = 500
export const LIMIT_TELEMETRIA_DEFAULT = 100
export const LIMIT_ALERTAS_DEFAULT = 100

/** Backoff exponencial de reconexión WebSocket. */
export const RECONNECT_BASE_MS = 1_000
export const RECONNECT_MAX_MS = 30_000
/** Tiempo abierto a partir del cual una reconexión se considera estable (el servidor puede aceptar y cortar). */
export const WS_ENLACE_ESTABLE_MS = 3_000

/** Código de cierre con el que el backend rechaza un token inválido/expirado en /ws/live. */
export const WS_CLOSE_TOKEN_INVALIDO = 4401

/** Edad hasta la cual una lectura se muestra «En vivo»; pasada, «Actualizado» con su edad. */
export const EDAD_LECTURA_OBSOLETA_MS = 30_000
/**
 * Edad a partir de la cual se avisa «Sin datos nuevos», en el estado y en el gráfico. Los medidores
 * informan cada 5 min y el backend los da por fuera de línea a los 900 s: es el mismo límite.
 */
export const EDAD_SIN_DATOS_NUEVOS_MS = 15 * 60_000
/** Intervalo del reloj interno que refresca la edad de lectura en pantalla. */
export const EDAD_LECTURA_TICK_MS = 1_000
/** Intervalo de fallback polling cuando el WebSocket está desconectado. */
export const FALLBACK_POLL_INTERVAL_MS = 30_000

/** Ventanas por defecto de los históricos. */
export const HORAS_HISTORICO_DEFAULT = 24
export const DIAS_HISTORICO_DEFAULT = 7
/** Ventana amplia para el histograma de distribución de consumo (intenta cubrir ambos regímenes: parada y marcha). */
export const HORAS_HISTOGRAMA_DEFAULT = 168

/**
 * Inactividad de sesión (ISO 27001 A.5.15 y A.8.11 / Issue #74).
 * Terminales industriales compartidas: aviso a los 15 min y cierre forzoso a los 20 min.
 */
export const TIEMPO_INACTIVIDAD_AVISO_MS = 15 * 60 * 1000
export const TIEMPO_INACTIVIDAD_EXPIRACION_MS = 20 * 60 * 1000

/** Claves de persistencia local (sin secretos). */
export const TEMA_STORAGE_KEY = 'datamaq.tema'
export const PLEGADO_STORAGE_PREFIJO = 'datamaq.plegado.'

/**
 * Validación de la URL a la que la SPA navega tras el consentimiento OAuth (#139).
 *
 * La URL llega del backend (`redirect_url`) o se arma desde `redirect_uri`, que viene de la query
 * de la página. Sin esta validación, `window.location.href = url` ejecuta `javascript:`, `data:`
 * o `vbscript:` en el origen de DataMaq (XSS).
 */

import { logWarn } from '@/shared/utils/logger'

/**
 * Esquemas de app nativa (p. ej. `miapp` en `miapp://callback`) habilitados como destino de
 * redirección. Por defecto ninguno. Lo define el dueño del producto; agregar un esquema acá es una
 * decisión de seguridad.
 */
export const ESQUEMAS_REDIRECCION_NATIVOS: readonly string[] = []

/** Mensaje que ve la persona. No incluye la URL recibida. */
export const MENSAJE_REDIRECCION_INSEGURA =
  'La aplicación de destino no es válida. No se completó la autorización. Reintentá desde tu conector o aplicación.'

/** Esquemas que nunca se navegan, aunque alguien los agregue a la configuración nativa. */
const ESQUEMAS_PROHIBIDOS: readonly string[] = ['javascript', 'data', 'vbscript', 'file', 'blob']

const ESQUEMAS_WEB: readonly string[] = ['http', 'https']

export type ResultadoRedireccion =
  { ok: true } | { ok: false; motivo: 'invalida' | 'esquema_no_permitido' }

export function validarUrlRedireccion(
  url: string,
  esquemasNativos: readonly string[] = ESQUEMAS_REDIRECCION_NATIVOS,
): ResultadoRedireccion {
  let parseada: URL
  try {
    parseada = new URL(url)
  } catch (err) {
    // No loguear err.message ni la URL cruda: new URL() incluye el input completo en el mensaje.
    logWarn('oauth:redireccion:url_invalida', {
      error: err instanceof Error ? err.name : 'URLParseError',
    })
    return { ok: false, motivo: 'invalida' }
  }
  const esquema = parseada.protocol.slice(0, -1).toLowerCase()
  if (ESQUEMAS_PROHIBIDOS.includes(esquema)) return { ok: false, motivo: 'esquema_no_permitido' }
  if (ESQUEMAS_WEB.includes(esquema)) return { ok: true }
  const nativos = esquemasNativos.map((e) => e.toLowerCase())
  if (nativos.includes(esquema)) return { ok: true }
  return { ok: false, motivo: 'esquema_no_permitido' }
}

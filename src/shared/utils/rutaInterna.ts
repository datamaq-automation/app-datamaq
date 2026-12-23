const BASE = 'https://interno.invalid'

/**
 * Ruta de esta app a la que volver tras el login, o `null` si `valor` podría llevar a otro sitio.
 * La interpreta `URL`, como el navegador: `//otro`, `/\otro` y `/<tab>/otro` también son otro sitio.
 */
export function rutaInterna(valor: unknown): string | null {
  if (typeof valor !== 'string' || !valor.startsWith('/')) return null
  try {
    const url = new URL(valor, BASE)
    return url.origin === BASE && !url.pathname.startsWith('//') ? valor : null
  } catch {
    return null
  }
}

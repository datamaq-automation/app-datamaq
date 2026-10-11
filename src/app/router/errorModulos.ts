export const CLAVE_REINTENTO_CHUNK = 'datamaq_chunk_retry'

/**
 * Determina si un error corresponde al fallo de carga de un módulo dinámico de JavaScript
 * (típico cuando un nuevo despliegue genera nuevos hashes y los anteriores ya no existen).
 * Soporta las cadenas de error emitidas por Chromium, Firefox y WebKit/Safari.
 */
export function esErrorModuloDinamico(error: unknown): boolean {
  if (!error) {
    return false
  }

  const mensaje =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : typeof (error as { message?: unknown }).message === 'string'
          ? (error as { message: string }).message
          : ''

  if (!mensaje) {
    return false
  }

  return (
    mensaje.includes('Failed to fetch dynamically imported module') ||
    mensaje.includes('error loading dynamically imported module') ||
    mensaje.includes('Importing a module script failed')
  )
}

/**
 * Maneja el fallo de carga de un chunk dinámico:
 * - Realiza una recarga completa de la página para obtener el `index.html` actualizado.
 * - Protege contra bucles infinitos de recarga usando `sessionStorage`.
 */
export function manejarErrorModuloDinamico(error: unknown, toFullPath?: string): void {
  if (!esErrorModuloDinamico(error)) {
    return
  }

  if (typeof window === 'undefined' || typeof sessionStorage === 'undefined') {
    return
  }

  const yaReintentado = sessionStorage.getItem(CLAVE_REINTENTO_CHUNK)

  if (!yaReintentado) {
    sessionStorage.setItem(CLAVE_REINTENTO_CHUNK, 'true')

    const rutaActual = window.location.pathname + window.location.search
    const rutaDestino = toFullPath || rutaActual

    if (rutaDestino !== rutaActual && !rutaDestino.startsWith('#')) {
      window.location.assign(rutaDestino)
    } else {
      window.location.reload()
    }
  } else {
    // Si ya se recargó y el chunk sigue fallando, evitamos bucles infinitos
    sessionStorage.removeItem(CLAVE_REINTENTO_CHUNK)
    console.error('Error persistente cargando módulo dinámico tras recarga:', error)
  }
}

/** Observabilidad de la SPA: logs estructurados con prefijo [datamaq]. */

type Metadatos = Record<string, unknown>

function extraerOrigenDelLog(): string {
  const stack = (new Error().stack || '').split('\n')

  // Buscar la primera línea que no sea del logger
  for (const linea of stack) {
    if (!linea.includes('logger.ts') && !linea.includes('extraerOrigenDelLog')) {
      // Formato en Chrome: "    at function (archivo.ts:linea:columna)"
      // Formato en Firefox: "función@archivo.ts:linea:columna"
      const matchChrome = linea.match(/\(([^)]+):(\d+):(\d+)\)/)
      const matchFirefox = linea.match(/([^@]+)@(.+):(\d+):(\d+)/)

      if (matchChrome) {
        const archivo = matchChrome[1]!.split('/').pop()
        return `${archivo}:${matchChrome[2]}`
      }
      if (matchFirefox) {
        const archivo = matchFirefox[2]!.split('/').pop()
        return `${archivo}:${matchFirefox[3]}`
      }
    }
  }
  return 'unknown'
}

export function logError(contexto: string, metadatos: Metadatos = {}): void {
  console.error(`[datamaq] ${extraerOrigenDelLog()}`, contexto, metadatos)
}

export function logInfo(contexto: string, metadatos: Metadatos = {}): void {
  console.info(`[datamaq] ${extraerOrigenDelLog()}`, contexto, metadatos)
}

export function logWarn(contexto: string, metadatos: Metadatos = {}): void {
  console.warn(`[datamaq] ${extraerOrigenDelLog()}`, contexto, metadatos)
}

/** Silenciado por defecto (incluso en `npm run dev`): activar con `localStorage.datamaq_debug = 'true'`. */
export function logDebug(contexto: string, metadatos: Metadatos = {}): void {
  if (typeof localStorage !== 'undefined' && localStorage.getItem('datamaq_debug') === 'true') {
    console.debug(`[datamaq] ${extraerOrigenDelLog()}`, contexto, metadatos)
  }
}

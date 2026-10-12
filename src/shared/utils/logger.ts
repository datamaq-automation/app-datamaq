/** Observabilidad de la SPA: logs estructurados con prefijo dinámico según marca. */

import { MARCA } from '@/shared/config/marca'
import { obtenerVersion } from '@/shared/utils/version'

type Metadatos = Record<string, unknown>

/** Antepone la versión del build: un error de consola siempre dice de qué commit viene. */
function conVersion(metadatos: Metadatos): Metadatos {
  return { version: obtenerVersion().version, ...metadatos }
}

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
  console.error(
    `[${MARCA.nombreCorto.toLowerCase()}] ${extraerOrigenDelLog()}`,
    contexto,
    conVersion(metadatos),
  )
}

/** Mismo criterio que `logDebug`: `info` solo sale con el flag activo, así producción no lo imprime. */
export function logInfo(contexto: string, metadatos: Metadatos = {}): void {
  if (!debugHabilitado()) return
  console.info(
    `[${MARCA.nombreCorto.toLowerCase()}] ${extraerOrigenDelLog()}`,
    contexto,
    conVersion(metadatos),
  )
}

export function logWarn(contexto: string, metadatos: Metadatos = {}): void {
  console.warn(
    `[${MARCA.nombreCorto.toLowerCase()}] ${extraerOrigenDelLog()}`,
    contexto,
    conVersion(metadatos),
  )
}

/** Silenciado por defecto (incluso en `npm run dev`): activar con `localStorage.${MARCA.nombreCorto.toLowerCase()}_debug = 'true'`. */
export function logDebug(contexto: string, metadatos: Metadatos = {}): void {
  if (!debugHabilitado()) return
  console.debug(
    `[${MARCA.nombreCorto.toLowerCase()}] ${extraerOrigenDelLog()}`,
    contexto,
    conVersion(metadatos),
  )
}

function debugHabilitado(): boolean {
  const debugKey = `${MARCA.nombreCorto.toLowerCase()}_debug`
  return typeof localStorage !== 'undefined' && localStorage.getItem(debugKey) === 'true'
}

/** Observabilidad de la SPA: logs estructurados con prefijo [datamaq]. */

type Metadatos = Record<string, unknown>

export function logError(contexto: string, metadatos: Metadatos = {}): void {
  console.error('[datamaq]', contexto, metadatos)
}

export function logInfo(contexto: string, metadatos: Metadatos = {}): void {
  console.info('[datamaq]', contexto, metadatos)
}

export function logWarn(contexto: string, metadatos: Metadatos = {}): void {
  console.warn('[datamaq]', contexto, metadatos)
}

export function logDebug(contexto: string, metadatos: Metadatos = {}): void {
  if (
    import.meta.env.DEV ||
    (typeof localStorage !== 'undefined' && localStorage.getItem('datamaq_debug') === 'true')
  ) {
    console.debug('[datamaq]', contexto, metadatos)
  }
}

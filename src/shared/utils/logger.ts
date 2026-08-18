/** Observabilidad de la SPA: logs estructurados con prefijo [datamaq]. */

type Metadatos = Record<string, unknown>

export function logError(contexto: string, metadatos: Metadatos = {}): void {
  console.error('[datamaq]', contexto, metadatos)
}

export function logInfo(contexto: string, metadatos: Metadatos = {}): void {
  console.info('[datamaq]', contexto, metadatos)
}

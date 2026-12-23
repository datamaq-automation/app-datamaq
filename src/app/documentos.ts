/** Documentación que se abre desde el menú de la cuenta (escritorio y móvil). */
export const DOCUMENTOS = [
  { id: 'guias', titulo: 'Guías de gestión de energía' },
  { id: 'normativas', titulo: 'Criterios de medición' },
] as const

export type IdDocumento = (typeof DOCUMENTOS)[number]['id']

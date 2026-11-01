/**
 * Parseo defensivo de respuestas del backend.
 *
 * El contrato evoluciona del lado del servidor (valores nuevos en enums, campos que pasan a
 * `null`). Validar con `.parse()` a secas convierte cualquiera de esos cambios en una pantalla
 * caída y un volcado JSON de Zod a la vista del operador. Estos helpers degradan en su lugar:
 * el detalle técnico va al log, la UI recibe un mensaje legible o los datos que sí sirven.
 */

import type { z } from 'zod'

import { logError, logWarn } from '@/shared/utils/logger'

/**
 * Valida un objeto único. Ante fallo loguea el detalle de Zod y lanza un error legible en
 * español, en lugar del volcado de issues que el store terminaría mostrando en pantalla.
 */
export function parsearSeguro<S extends z.ZodTypeAny>(
  schema: S,
  data: unknown,
  contexto: string,
): z.infer<S> {
  const resultado = schema.safeParse(data)
  if (resultado.success) return resultado.data
  logError('contrato:respuesta_invalida', {
    contexto,
    issues: resultado.error.issues,
  })
  throw new Error(`Respuesta inesperada del backend (${contexto})`)
}

/**
 * Valida una lista ítem por ítem y descarta los inválidos. Una lectura malformada dentro de un
 * histórico de 500 puntos deja de vaciar el gráfico entero: se pierde ese punto, no la serie.
 */
export function parsearLista<S extends z.ZodTypeAny>(
  schema: S,
  data: unknown,
  contexto: string,
): Array<z.infer<S>> {
  if (!Array.isArray(data)) {
    logError('contrato:lista_invalida', { contexto, ...describirNoLista(data) })
    throw new Error(`Respuesta inesperada del backend (${contexto})`)
  }

  const validos: Array<z.infer<S>> = []
  const issuesDeFallidos: z.ZodIssue[][] = []
  for (const item of data) {
    const resultado = schema.safeParse(item)
    if (resultado.success) {
      validos.push(resultado.data)
    } else {
      issuesDeFallidos.push(resultado.error.issues)
    }
  }

  if (issuesDeFallidos.length > 0) {
    logWarn('contrato:items_descartados', {
      contexto,
      descartados: issuesDeFallidos.length,
      total: data.length,
      issues: agruparIssues(issuesDeFallidos),
    })
  }
  return validos
}

const LARGO_VISTA_PREVIA_HTML = 120
const MAX_CLAVES_LOGUEADAS = 10
const PARECE_HTML = /^\s*<(?:!doctype|html)/i

/**
 * Describe para el log qué llegó en lugar de una lista, sin exponer datos del backend: `logError`
 * sale también en producción y un JSON truncado puede traer datos reales (decisión #49).
 *
 * - Texto que parece HTML (la página de la SPA cuando falta el proxy `/api`): no lleva datos, así
 *   que se registra una vista previa.
 * - Cualquier otro texto: solo `largo` y `primerCaracter`, que alcanzan para distinguir un JSON
 *   truncado (`[`, `{`) de un JSON que es un string (`"`).
 * - Objeto: solo los nombres de sus claves.
 */
function describirNoLista(data: unknown): Record<string, unknown> {
  const tipoRecibido = typeof data
  if (typeof data === 'string') {
    const pareceHtml = PARECE_HTML.test(data)
    return {
      tipoRecibido,
      pareceHtml,
      largo: data.length,
      primerCaracter: data.trimStart().charAt(0),
      ...(pareceHtml && { vistaPrevia: data.slice(0, LARGO_VISTA_PREVIA_HTML) }),
    }
  }
  if (typeof data === 'object' && data !== null) {
    return { tipoRecibido, claves: Object.keys(data).slice(0, MAX_CLAVES_LOGUEADAS) }
  }
  return { tipoRecibido }
}

interface IssueAgrupado {
  codigo: string
  campo: string
  cantidad: number
  ejemplo: string
}

/**
 * Cuenta los issues de todos los ítems descartados agrupados por código y campo. Dos ítems que
 * fallan por motivos distintos quedan como dos filas; antes solo se veía el primero.
 */
function agruparIssues(issuesPorItem: z.ZodIssue[][]): IssueAgrupado[] {
  const grupos = new Map<string, IssueAgrupado>()
  for (const issues of issuesPorItem) {
    for (const issue of issues) {
      const campo = issue.path.join('.') || '(raíz)'
      const clave = `${issue.code}|${campo}`
      const existente = grupos.get(clave)
      if (existente) {
        existente.cantidad += 1
      } else {
        grupos.set(clave, { codigo: issue.code, campo, cantidad: 1, ejemplo: issue.message })
      }
    }
  }
  return [...grupos.values()].sort((x, y) => y.cantidad - x.cantidad)
}

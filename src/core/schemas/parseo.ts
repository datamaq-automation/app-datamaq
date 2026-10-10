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
    logError('contrato:lista_invalida', { contexto, tipoRecibido: typeof data })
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

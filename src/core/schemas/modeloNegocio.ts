import { z } from 'zod'

/**
 * PROVISORIO: contrato del Business Model Canvas. El backend (`datamaq-telemetry`) todavía no lo
 * expone; el contrato definitivo lo coordina el padre. Mientras tanto la app usa el adaptador
 * mock de `core/services/modeloNegocio.ts`.
 */

/** Los 9 bloques del Business Model Canvas, en el orden de la plantilla. */
export const CLAVES_BLOQUE_CANVAS = [
  'segmentos_clientes',
  'propuesta_valor',
  'canales',
  'relacion_clientes',
  'fuentes_ingreso',
  'recursos_clave',
  'actividades_clave',
  'socios_clave',
  'estructura_costos',
] as const

export const ClaveBloqueCanvasSchema = z.enum(CLAVES_BLOQUE_CANVAS)

export const TEXTO_ITEM_CANVAS_MAX = 500

export const ItemCanvasSchema = z.object({
  id: z.string().min(1),
  texto: z.string().min(1).max(TEXTO_ITEM_CANVAS_MAX),
})

export const BloqueCanvasSchema = z.object({
  clave: ClaveBloqueCanvasSchema,
  items: z.array(ItemCanvasSchema),
})

/** Modelo completo: los 9 bloques, siempre presentes, aunque estén vacíos. */
export const ModeloNegocioSchema = z.array(BloqueCanvasSchema).length(CLAVES_BLOQUE_CANVAS.length)

export type ClaveBloqueCanvas = z.infer<typeof ClaveBloqueCanvasSchema>
export type ItemCanvas = z.infer<typeof ItemCanvasSchema>
export type BloqueCanvas = z.infer<typeof BloqueCanvasSchema>
export type ModeloNegocio = z.infer<typeof ModeloNegocioSchema>

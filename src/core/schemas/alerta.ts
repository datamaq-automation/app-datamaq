import { z } from 'zod'

export const AlertaSchema = z.object({
  id: z.number(),
  dispositivo_id: z.string(),
  tipo_alerta: z.string(),
  severidad: z.string(),
  mensaje: z.string(),
  esta_resuelta: z.boolean(),
  disparada_en: z.string(),
  resuelta_en: z.string().nullable(),
  fase: z.enum(['R', 'S', 'T', 'N', '3F', 'TOTAL', 'L1', 'L2', 'L3']).nullable().optional(),
  valor_medido: z.number().nullable().optional(),
  valor_umbral: z.number().nullable().optional(),
  unidad: z.string().nullable().optional(),
  categoria: z.string().nullable().optional(),
  duracion_segundos: z.number().nullable().optional(),
  observaciones: z.string().nullable().optional(),
})

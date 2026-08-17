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
})

import { z } from 'zod'

export const PlantaSchema = z.object({
  id: z.string(),
  organizacion_id: z.string(),
  nombre: z.string(),
  slug: z.string(),
  direccion: z.string().nullable(),
  latitud: z.number().nullable(),
  longitud: z.number().nullable(),
  categoria_tarifaria: z.enum(['T1-R', 'T1-G', 'T2', 'T3']).nullable().optional(),
  creado_en: z.string(),
  actualizado_en: z.string(),
})

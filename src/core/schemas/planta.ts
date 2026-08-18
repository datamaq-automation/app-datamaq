import { z } from 'zod'

export const PlantaSchema = z.object({
  id: z.string(),
  organizacion_id: z.string(),
  nombre: z.string(),
  direccion: z.string().nullable(),
  latitud: z.number().nullable(),
  longitud: z.number().nullable(),
  creado_en: z.string(),
  actualizado_en: z.string(),
})

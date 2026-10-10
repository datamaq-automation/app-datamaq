import { z } from 'zod'

export const PlantaSchema = z.object({
  id: z.string(),
  organizacion_id: z.string(),
  nombre: z.string(),
  slug: z.string(),
  direccion: z.string().nullable(),
  latitud: z.number().nullable(),
  longitud: z.number().nullable(),
  // Texto libre, como en dispositivos: la tarifa depende de la distribuidora y del nivel de tensión
  // (p. ej. `T3-MT`). Un enum acá descartaría la planta entera.
  categoria_tarifaria: z.string().nullable().optional(),
  creado_en: z.string(),
  actualizado_en: z.string(),
})

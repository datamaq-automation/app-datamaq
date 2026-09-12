import type { z } from 'zod'

import type { NodoUnifilarSchema, PlantaUnifilarSchema } from '@/core/schemas/plantaUnifilar'

export type NodoUnifilar = z.infer<typeof NodoUnifilarSchema>
export type PlantaUnifilar = z.infer<typeof PlantaUnifilarSchema>

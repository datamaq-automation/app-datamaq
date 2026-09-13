import type { z } from 'zod'

import type {
  NodoResumenHistoricoItemSchema,
  NodoResumenSchema,
  NodoUnifilarSchema,
  PlantaUnifilarSchema,
} from '@/core/schemas/plantaUnifilar'

export type NodoUnifilar = z.infer<typeof NodoUnifilarSchema>
export type PlantaUnifilar = z.infer<typeof PlantaUnifilarSchema>
export type NodoResumen = z.infer<typeof NodoResumenSchema>
export type NodoResumenHistoricoItem = z.infer<typeof NodoResumenHistoricoItemSchema>

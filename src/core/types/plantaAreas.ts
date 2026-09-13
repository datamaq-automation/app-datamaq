import type { z } from 'zod'

import type {
  AreaPlantaSchema,
  LineaProduccionSchema,
  PlantaAreasSchema,
} from '@/core/schemas/plantaAreas'

export type LineaProduccion = z.infer<typeof LineaProduccionSchema>
export type AreaPlanta = z.infer<typeof AreaPlantaSchema>
export type PlantaAreas = z.infer<typeof PlantaAreasSchema>

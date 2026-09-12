import type { z } from 'zod'

import type { AreaPlantaSchema, PlantaAreasSchema } from '@/core/schemas/plantaAreas'

export type AreaPlanta = z.infer<typeof AreaPlantaSchema>
export type PlantaAreas = z.infer<typeof PlantaAreasSchema>

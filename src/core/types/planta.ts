import type { z } from 'zod'

import type { PlantaSchema } from '@/core/schemas/planta'

export type Planta = z.infer<typeof PlantaSchema>

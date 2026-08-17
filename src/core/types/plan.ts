import type { z } from 'zod'

import type { PlanSchema, VisibilidadPlanSchema } from '@/core/schemas/plan'

export type Plan = z.infer<typeof PlanSchema>
export type VisibilidadPlan = z.infer<typeof VisibilidadPlanSchema>

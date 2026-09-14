import type { z } from 'zod'

import type { CheckoutSuscripcionResponseSchema } from '@/core/schemas/suscripcion'

export type CheckoutSuscripcionResponse = z.infer<typeof CheckoutSuscripcionResponseSchema>

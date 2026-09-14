import { z } from 'zod'

export const CheckoutSuscripcionResponseSchema = z.object({
  preapproval_id: z.string(),
  init_point: z.string(),
})

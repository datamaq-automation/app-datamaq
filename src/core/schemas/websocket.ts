import { z } from 'zod'

export const MensajeWSSchema = z.object({
  topic: z.string(),
  data: z.record(z.string(), z.unknown()),
  received_at: z.string(),
})

import type { z } from 'zod'

import type { MensajeWSSchema } from '@/core/schemas/websocket'

export type MensajeWS = z.infer<typeof MensajeWSSchema>

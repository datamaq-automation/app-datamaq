import type { z } from 'zod'

import type { AlertaSchema } from '@/core/schemas/alerta'

export type Alerta = z.infer<typeof AlertaSchema>
export type FaseAlerta = 'R' | 'S' | 'T' | 'N' | '3F' | 'TOTAL'

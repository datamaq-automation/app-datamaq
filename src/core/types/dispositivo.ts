import type { z } from 'zod'

import type { DispositivoSchema } from '@/core/schemas/dispositivo'

export type Dispositivo = z.infer<typeof DispositivoSchema>

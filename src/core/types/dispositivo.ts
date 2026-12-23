import type { z } from 'zod'

import type { CalibracionMedidorSchema, DispositivoSchema } from '@/core/schemas/dispositivo'

export type Dispositivo = z.infer<typeof DispositivoSchema>
export type CalibracionMedidor = z.infer<typeof CalibracionMedidorSchema>

/** Cuerpo de `PATCH /dispositivos/{id}/calibracion`. Un campo ausente no se escribe. */
export interface CambioCalibracion {
  /** Queda en la auditoría. El backend exige 5 caracteres o más. */
  motivo: string
  invertido?: boolean
  /** «R-T-S»; `null` lo deja sin definir. */
  orden_fases?: string | null
}

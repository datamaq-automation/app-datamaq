import type { z } from 'zod'

import type {
  AcumuladoEnergiaSchema,
  LecturaInstantaneaSchema,
  MedicionFaseSchema,
  TelemetriaLatestSchema,
} from '@/core/schemas/telemetria'

export type MedicionFase = z.infer<typeof MedicionFaseSchema>
export type LecturaInstantanea = z.infer<typeof LecturaInstantaneaSchema>
export type AcumuladoEnergia = z.infer<typeof AcumuladoEnergiaSchema>
export type TelemetriaLatest = z.infer<typeof TelemetriaLatestSchema>

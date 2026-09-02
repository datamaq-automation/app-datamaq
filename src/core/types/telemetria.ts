import type { z } from 'zod'

import type {
  AcumuladoEnergiaSchema,
  AnaliticaCalidadEnergiaSchema,
  EnergiaAgregadaSchema,
  EstadoFactorPotenciaSchema,
  EstadoTensionSchema,
  LecturaInstantaneaSchema,
  MedicionFaseSchema,
  TelemetriaLatestSchema,
} from '@/core/schemas/telemetria'

export type EstadoFactorPotencia = z.infer<typeof EstadoFactorPotenciaSchema>
export type EstadoTension = z.infer<typeof EstadoTensionSchema>
export type AnaliticaCalidadEnergia = z.infer<typeof AnaliticaCalidadEnergiaSchema>
export type MedicionFase = z.infer<typeof MedicionFaseSchema>
export type LecturaInstantanea = z.infer<typeof LecturaInstantaneaSchema>
export type AcumuladoEnergia = z.infer<typeof AcumuladoEnergiaSchema>
export type EnergiaAgregada = z.infer<typeof EnergiaAgregadaSchema>
export type TelemetriaLatest = z.infer<typeof TelemetriaLatestSchema>

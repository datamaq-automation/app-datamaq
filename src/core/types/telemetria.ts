import type { z } from 'zod'

import type {
  AcumuladoEnergiaSchema,
  AnaliticaBancoCapacitoresPlantaSchema,
  AnaliticaCalidadEnergiaSchema,
  DiagnosticoInstalacionSchema,
  EnergiaAgregadaSchema,
  EstadoFactorPotenciaSchema,
  EstadoMetrologicoLecturaSchema,
  EstadoTensionSchema,
  LecturaInstantaneaSchema,
  MedicionFaseSchema,
  TelemetriaLatestSchema,
} from '@/core/schemas/telemetria'

export type EstadoFactorPotencia = z.infer<typeof EstadoFactorPotenciaSchema>
export type EstadoTension = z.infer<typeof EstadoTensionSchema>
export type EstadoMetrologicoLectura = z.infer<typeof EstadoMetrologicoLecturaSchema>
export type DiagnosticoInstalacion = z.infer<typeof DiagnosticoInstalacionSchema>
export type AnaliticaCalidadEnergia = z.infer<typeof AnaliticaCalidadEnergiaSchema>
export type AnaliticaBancoCapacitoresPlanta = z.infer<typeof AnaliticaBancoCapacitoresPlantaSchema>
export type MedicionFase = z.infer<typeof MedicionFaseSchema>
export type LecturaInstantanea = z.infer<typeof LecturaInstantaneaSchema>
export type AcumuladoEnergia = z.infer<typeof AcumuladoEnergiaSchema>
export type EnergiaAgregada = z.infer<typeof EnergiaAgregadaSchema>
export type TelemetriaLatest = z.infer<typeof TelemetriaLatestSchema>

/**
 * Serie histórica de una ventana `[hasta - hours, hasta]` junto con el corte de retención que
 * informa el backend en `X-Datos-Desde` (`null` = sin corte conocido: no limita la navegación).
 */
export interface VentanaHistorica<T> {
  items: T[]
  datosDesde: Date | null
  /** Potencia de referencia para fijar el eje Y (`X-Potencia-Referencia-W`); `null` = sin referencia. */
  potenciaReferenciaW: number | null
}

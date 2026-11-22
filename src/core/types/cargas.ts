import type { z } from 'zod'

import type {
  AnalisisConsumoSchema,
  AtribucionConsumoSchema,
  CargaCreateSchema,
  CargaSchema,
  CargaUpdateSchema,
  CategoriaCargaSchema,
  ConfirmarFirmaRequestSchema,
  CorregirIntervaloSchema,
  FirmaCargaSchema,
  IntervaloActividadSchema,
  ItemAtribucionSchema,
  NaturalezaElectricaSchema,
  OrigenClasificacionCargaSchema,
  OrigenFirmaSchema,
  PatronOperacionSchema,
} from '@/core/schemas/cargas'

export type CategoriaCarga = z.infer<typeof CategoriaCargaSchema>
export type NaturalezaElectrica = z.infer<typeof NaturalezaElectricaSchema>
export type PatronOperacion = z.infer<typeof PatronOperacionSchema>
export type OrigenClasificacionCarga = z.infer<typeof OrigenClasificacionCargaSchema>
export type OrigenFirma = z.infer<typeof OrigenFirmaSchema>

/** Etiqueta legible de cada origen de firma (#99). Cubre todos los valores del backend. */
export const ETIQUETA_ORIGEN_FIRMA: Readonly<Record<OrigenFirma, string>> = {
  CHAPA: 'Firma de chapa',
  CAMPANA: 'Firma medida en campaña',
  INFERIDA: 'Firma inferida por el sistema',
  CONFIRMADA: 'Firma confirmada por el operador',
}

export type FirmaCarga = z.infer<typeof FirmaCargaSchema>
export type Carga = z.infer<typeof CargaSchema>
export type CargaCreate = z.infer<typeof CargaCreateSchema>
export type CargaUpdate = z.infer<typeof CargaUpdateSchema>

export type ItemAtribucion = z.infer<typeof ItemAtribucionSchema>
export type AtribucionConsumo = z.infer<typeof AtribucionConsumoSchema>
export type AnalisisConsumo = z.infer<typeof AnalisisConsumoSchema>
export type IntervaloActividad = z.infer<typeof IntervaloActividadSchema>
export type CorregirIntervaloRequest = z.infer<typeof CorregirIntervaloSchema>
export type ConfirmarFirmaRequest = z.infer<typeof ConfirmarFirmaRequestSchema>

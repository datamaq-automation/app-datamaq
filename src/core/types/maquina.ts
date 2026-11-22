import type { z } from 'zod'
import type {
  ConfianzaInferidaSchema,
  HistogramaPotenciaSchema,
  MaquinaCreateSchema,
  MaquinaSchema,
  MaquinaUpdateSchema,
} from '@/core/schemas/maquina'

export type Maquina = z.infer<typeof MaquinaSchema>
export type MaquinaCreate = z.infer<typeof MaquinaCreateSchema>
export type MaquinaUpdate = z.infer<typeof MaquinaUpdateSchema>
export type HistogramaPotencia = z.infer<typeof HistogramaPotenciaSchema>
export type ConfianzaInferida = z.infer<typeof ConfianzaInferidaSchema>

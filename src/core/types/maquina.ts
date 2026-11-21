import type { z } from 'zod'
import type {
  ConfianzaInferidaSchema,
  HistogramaPotenciaSchema,
  MaquinaCreateSchema,
  MaquinaInferidaSchema,
  MaquinaSchema,
  MaquinaUpdateSchema,
  OrigenMaquinaSchema,
} from '@/core/schemas/maquina'

export type Maquina = z.infer<typeof MaquinaSchema>
export type MaquinaCreate = z.infer<typeof MaquinaCreateSchema>
export type MaquinaUpdate = z.infer<typeof MaquinaUpdateSchema>
export type HistogramaPotencia = z.infer<typeof HistogramaPotenciaSchema>
export type MaquinaInferida = z.infer<typeof MaquinaInferidaSchema>
export type ConfianzaInferida = z.infer<typeof ConfianzaInferidaSchema>
export type OrigenMaquina = z.infer<typeof OrigenMaquinaSchema>

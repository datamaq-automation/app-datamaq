import type { z } from 'zod'

import type {
  AgregadoPorFaseSchema,
  BancoRecomendadoSchema,
  CompensacionHistoricaSchema,
  FaseAgregadaSchema,
  NodoResumenHistoricoItemSchema,
  NodoResumenSchema,
  NodoUnifilarSchema,
  PlantaUnifilarSchema,
} from '@/core/schemas/plantaUnifilar'

export type NodoUnifilar = z.infer<typeof NodoUnifilarSchema>
export type PlantaUnifilar = z.infer<typeof PlantaUnifilarSchema>
export type FaseAgregada = z.infer<typeof FaseAgregadaSchema>
export type AgregadoPorFase = z.infer<typeof AgregadoPorFaseSchema>
export type BancoRecomendado = z.infer<typeof BancoRecomendadoSchema>
export type CompensacionHistorica = z.infer<typeof CompensacionHistoricaSchema>
export type NodoResumen = z.infer<typeof NodoResumenSchema>
export type NodoResumenHistoricoItem = z.infer<typeof NodoResumenHistoricoItemSchema>

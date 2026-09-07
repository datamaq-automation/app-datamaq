import type { z } from 'zod'
import type {
  MetricasOEEResponseSchema,
  MetricasOEEFiltroSchema,
} from '@/core/schemas/disponibilidad'

export type MetricasOEEResponse = z.infer<typeof MetricasOEEResponseSchema>
export type MetricasOEEFiltro = z.infer<typeof MetricasOEEFiltroSchema>

export type CategoriaOEE = 'excelente' | 'aceptable' | 'critico'

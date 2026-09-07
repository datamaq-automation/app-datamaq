import { z } from 'zod'

export const MetricasOEEResponseSchema = z.object({
  maquina_id: z.string().min(1),
  periodo_inicio: z.string(),
  periodo_fin: z.string(),
  tiempo_total_segundos: z.number().nonnegative(),
  tiempo_marcha_segundos: z.number().nonnegative(),
  tiempo_parada_programada_segundos: z.number().nonnegative(),
  tiempo_parada_no_programada_segundos: z.number().nonnegative(),
  disponibilidad_oee_porcentaje: z.number().min(0).max(100),
  mtbf_horas: z.number().nonnegative().nullable(),
  mttr_horas: z.number().nonnegative().nullable(),
  cantidad_paradas_no_programadas: z.number().int().nonnegative(),
  cantidad_paradas_programadas: z.number().int().nonnegative(),
  cantidad_ciclos_marcha: z.number().int().nonnegative(),
})

export const MetricasOEEFiltroSchema = z.object({
  desde: z.string().optional(),
  hasta: z.string().optional(),
  dias: z.number().int().min(1).max(90).optional(),
})

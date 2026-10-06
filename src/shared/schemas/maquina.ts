import { z } from 'zod'

export const MaquinaInferidaSchema = z.object({
  id: z.string().uuid('ID debe ser UUID válido'),
  nombre: z.string().min(1).max(120),
  tipo_maquina: z.string().min(1),
  confianza: z.number().min(0.0).max(1.0),
  patrones_detectados: z.array(z.string()).default([]),
  energia_kwh_mes: z.number().min(0.0),
  costo_estimado_ars: z.number().min(0.0),
})

export type MaquinaInferida = z.infer<typeof MaquinaInferidaSchema>

export const ListaMaquinasInferidaSchema = z.object({
  dispositivo_id: z.string().uuid('ID dispositivo debe ser UUID válido'),
  maquinas_inferidas: z.array(MaquinaInferidaSchema).default([]),
  ultima_ejecucion_ml: z.string().datetime().nullable().optional(),
  total_confianza_prom: z.number().min(0.0).max(1.0).default(0.0),
})

export type ListaMaquinasInferida = z.infer<typeof ListaMaquinasInferidaSchema>

import { z } from 'zod'

export const MaquinaInferidaSchema = z.object({
  id: z.string().min(1),
  nombre: z.string().min(1),
  tipo_maquina: z.string().min(1),
  confianza: z.number().min(0).max(1),
  patrones_detectados: z.array(z.string()),
  energia_kwh_mes: z.number().min(0),
  costo_estimado_ars: z.number().min(0),
})

export type MaquinaInferida = z.infer<typeof MaquinaInferidaSchema>

export const ListaMaquinasInferidaSchema = z.object({
  dispositivo_id: z.string(),
  maquinas_inferidas: z.array(MaquinaInferidaSchema),
  ultima_ejecucion_ml: z.string().datetime(),
  total_confianza_prom: z.number().min(0).max(1),
})

export type ListaMaquinasInferida = z.infer<typeof ListaMaquinasInferidaSchema>

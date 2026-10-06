import { z } from 'zod'

export const NodoCriteriosSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  tipo: z.enum(['acometida', 'transformador', 'tgbt', 'seccional', 'carga']),
  parent_id: z.string().nullable(),
  nivel_tension: z.enum(['MT', 'BT']).optional(),
  device_id: z.string().nullable().optional(),
  es_virtual: z.boolean(),
  orden: z.number(),
  voltaje: z.string().nullable().optional(),
  corriente_nominal: z.number().nullable().optional(),
  tipo_fase: z.enum(['monofásica', 'trifásica']).nullable().optional(),
  estado: z.enum(['en_servicio', 'reserva_fria', 'fuera_servicio']).nullable().optional(),
  sector: z.string().nullable().optional(),
})

export type NodoCriterios = z.infer<typeof NodoCriteriosSchema>

import { z } from 'zod'

export const VisibilidadPlanSchema = z.enum(['PUBLICO', 'PRIVADO'])

export const PlanSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  descripcion: z.string(),
  precio_mensual_ars: z.number(),
  visibilidad: VisibilidadPlanSchema,
  retencion_dias: z.number(),
  granularidad_minutos: z.number(),
  max_dispositivos: z.number(),
  canales_notificacion: z.array(z.string()),
  creado_en: z.string(),
  actualizado_en: z.string(),
})

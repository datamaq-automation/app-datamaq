import { z } from 'zod'

export const VisibilidadPlanSchema = z.enum(['PUBLICO', 'PRIVADO'])

export const PrecioPlanSchema = z.union([
  z.number(),
  z
    .string()
    .trim()
    .refine((v) => v !== '' && !Number.isNaN(Number(v)), {
      message: 'El precio mensual debe ser un número válido',
    })
    .transform((v) => Number(v)),
])

export const PlanSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  descripcion: z.string(),
  precio_mensual_ars: PrecioPlanSchema,
  visibilidad: VisibilidadPlanSchema,
  retencion_dias: z.number(),
  granularidad_minutos: z.number(),
  max_dispositivos: z.number(),
  canales_notificacion: z.array(z.string()),
  creado_en: z.string(),
  actualizado_en: z.string(),
})

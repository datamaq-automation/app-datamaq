import { z } from 'zod'

export const CopilotMensajeHistorialSchema = z.object({
  rol: z.enum(['usuario', 'asistente']),
  texto: z.string(),
})

export const CopilotChatRequestSchema = z.object({
  mensaje: z.string().min(1),
  dispositivo_id: z.string().nullable().optional(),
  historial_contexto: z.array(CopilotMensajeHistorialSchema).optional(),
})

export const CopilotDiagnosticoAdjuntoSchema = z.object({
  requiere_accion: z.boolean(),
  sugerencia_kvar: z.number().nullable().optional(),
  alerta_relacionada_id: z.number().nullable().optional(),
})

export const CopilotChatResponseSchema = z.object({
  mensaje_id: z.string(),
  respuesta: z.string(),
  diagnostico_adjunto: CopilotDiagnosticoAdjuntoSchema.nullable().optional(),
  timestamp: z.string(),
})

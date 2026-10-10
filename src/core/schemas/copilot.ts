import { z } from 'zod'

export const PreguntaAsistenteRequestSchema = z.object({
  pregunta: z.string().min(2),
  conversacion_id: z.string().nullable().optional(),
  usuario_consiente_envio_groq: z.boolean(),
})

export const PreguntaAsistenteResponseSchema = z.object({
  respuesta: z.string(),
  intencion_detectada: z.string().nullable().optional(),
  consentimiento_requerido: z.boolean(),
  enviado_a_groq: z.boolean(),
  razon_sin_groq: z.string().nullable().optional(),
})

export const CopilotMensajeHistorialSchema = z.object({
  rol: z.enum(['usuario', 'asistente']),
  texto: z.string(),
})

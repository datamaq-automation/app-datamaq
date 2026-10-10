import type { z } from 'zod'
import type {
  CopilotMensajeHistorialSchema,
  PreguntaAsistenteRequestSchema,
  PreguntaAsistenteResponseSchema,
} from '@/core/schemas/copilot'

export type PreguntaAsistenteRequest = z.infer<typeof PreguntaAsistenteRequestSchema>
export type PreguntaAsistenteResponse = z.infer<typeof PreguntaAsistenteResponseSchema>
export type CopilotMensajeHistorial = z.infer<typeof CopilotMensajeHistorialSchema>

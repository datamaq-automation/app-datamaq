import type { z } from 'zod'
import type {
  CopilotChatRequestSchema,
  CopilotChatResponseSchema,
  CopilotDiagnosticoAdjuntoSchema,
  CopilotMensajeHistorialSchema,
} from '@/core/schemas/copilot'

export type CopilotMensajeHistorial = z.infer<typeof CopilotMensajeHistorialSchema>
export type CopilotChatRequest = z.infer<typeof CopilotChatRequestSchema>
export type CopilotDiagnosticoAdjunto = z.infer<typeof CopilotDiagnosticoAdjuntoSchema>
export type CopilotChatResponse = z.infer<typeof CopilotChatResponseSchema>

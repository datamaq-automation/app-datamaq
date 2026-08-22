import type { z } from 'zod'

import type { MensajeWSSchema } from '@/core/schemas/websocket'

export type EstadoConexion = 'desconectado' | 'conectando' | 'conectado'

export type MensajeWS = z.infer<typeof MensajeWSSchema>

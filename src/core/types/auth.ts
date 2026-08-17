import type { z } from 'zod'

import type { LoginRequestSchema, LoginResponseSchema } from '@/core/schemas/auth'

export type LoginRequest = z.infer<typeof LoginRequestSchema>
export type LoginResponse = z.infer<typeof LoginResponseSchema>

/** Sesión local de la SPA (Fase 1: login demo; ver docs/contrato-auth.md). */
export interface SesionUsuario {
  token: string
  usuario: string
}

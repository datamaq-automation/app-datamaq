import type { z } from 'zod'

import type { LoginRequestSchema, LoginResponseSchema } from '@/core/schemas/auth'

export type LoginRequest = z.infer<typeof LoginRequestSchema>
export type LoginResponse = z.infer<typeof LoginResponseSchema>

/** Sesión local de la SPA consumiendo el token emitido por el backend. */
export interface SesionUsuario {
  token: string
  usuario: string
  expiraEnMs: number
}

/** Indica si la sesión ya venció respecto a la marca de tiempo dada (ms). */
export function sesionExpirada(sesion: SesionUsuario, ahoraMs = Date.now()): boolean {
  return sesion.expiraEnMs <= ahoraMs
}

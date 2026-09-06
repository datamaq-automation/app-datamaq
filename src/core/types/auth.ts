import type { z } from 'zod'

import type { LoginRequestSchema, LoginResponseSchema } from '@/core/schemas/auth'

export type LoginRequest = z.infer<typeof LoginRequestSchema>
export type LoginResponse = z.infer<typeof LoginResponseSchema>

/** Roles de usuario emitidos por datamaq-telemetry (claim `rol` del JWT). */
export type RolUsuario = 'superadmin' | 'admin' | 'operador' | 'invitado'

/** Sesión local de la SPA. La verdad de la autenticación es la cookie HttpOnly del backend. */
export interface SesionUsuario {
  usuario: string
  rol: RolUsuario | null
  expiraEnMs: number | null
}

/** Respuesta de `GET /api/auth/me` (D-01). */
export interface MeResponse {
  usuario: string
  rol: RolUsuario
}

/** Indica si la sesión ya venció. `expiraEnMs: null` representa sesión restaurada sin marca local. */
export function sesionExpirada(sesion: SesionUsuario, ahoraMs = Date.now()): boolean {
  return sesion.expiraEnMs !== null && sesion.expiraEnMs <= ahoraMs
}

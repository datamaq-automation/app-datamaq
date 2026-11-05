import type { z } from 'zod'
import type {
  Activar2FARequestSchema,
  Desactivar2FARequestSchema,
  LoginRequestSchema,
  LoginResponseSchema,
  Operacion2FAResponseSchema,
  RestablecerContrasenaRequestSchema,
  Setup2FAResponseSchema,
  SolicitarRecuperacionRequestSchema,
  Verificar2FARequestSchema,
} from '@/core/schemas/auth'

export type LoginRequest = z.infer<typeof LoginRequestSchema>
export type LoginResponse = z.infer<typeof LoginResponseSchema>
export type Verificar2FARequest = z.infer<typeof Verificar2FARequestSchema>
export type Setup2FAResponse = z.infer<typeof Setup2FAResponseSchema>
export type Activar2FARequest = z.infer<typeof Activar2FARequestSchema>
export type Desactivar2FARequest = z.infer<typeof Desactivar2FARequestSchema>
export type Operacion2FAResponse = z.infer<typeof Operacion2FAResponseSchema>
export type SolicitarRecuperacionRequest = z.infer<typeof SolicitarRecuperacionRequestSchema>
export type RestablecerContrasenaRequest = z.infer<typeof RestablecerContrasenaRequestSchema>

/** Roles de usuario emitidos por datamaq-telemetry (claim `rol` del JWT). */
export type RolUsuario = 'superadmin' | 'admin' | 'operador' | 'solo_lectura'

/** Sesión local de la SPA. La verdad de la autenticación es la cookie HttpOnly del backend. */
export interface SesionUsuario {
  usuario: string
  rol: RolUsuario | null
  expiraEnMs: number | null
  totpHabilitado?: boolean
  organizationId?: number | string | null
  organizacionNombre?: string | null
  /** Estado comercial (Fase 5 del plan de billing) — ausente si el backend todavía no lo manda. */
  planNombre?: string | null
  modoFree?: boolean
  retentionDays?: number
  notificacionesHabilitadas?: boolean
  /** Cooperativa (sin fines de lucro): sin suscripción, retención ilimitada. */
  esCooperativa?: boolean
}

/** Respuesta de `GET /api/auth/me` (D-01). */
export interface MeResponse {
  usuario: string
  /** `null` si el backend devuelve un rol desconocido (cuentas viejas): sin acceso de escritura. */
  rol: RolUsuario | null
  /** `true` si el backend devolvió un rol retirado: la sesión debe cerrarse con aviso. */
  rolRetirado?: boolean
  totp_enabled?: boolean
  id?: number
  nombre?: string | null
  apellido?: string | null
  organization_id?: number | string | null
  organizacion_nombre?: string | null
  /** Estado comercial resuelto en vivo por el backend (no embebido en el JWT). */
  plan_nombre?: string | null
  modo_free?: boolean
  retention_days?: number
  notificaciones_habilitadas?: boolean
  /** Cooperativa (sin fines de lucro): sin suscripción, retención ilimitada. Backend §es_cooperativa. */
  es_cooperativa?: boolean
}

/** Indica si la sesión ya venció. `expiraEnMs: null` representa sesión restaurada sin marca local. */
export function sesionExpirada(sesion: SesionUsuario, ahoraMs = Date.now()): boolean {
  return sesion.expiraEnMs !== null && sesion.expiraEnMs <= ahoraMs
}

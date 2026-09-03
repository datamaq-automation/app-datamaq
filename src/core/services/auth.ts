import { httpClient } from '@/core/http/client'
import { LoginRequestSchema, LoginResponseSchema, MeResponseSchema } from '@/core/schemas/auth'
import type { LoginRequest, LoginResponse, MeResponse } from '@/core/types/auth'

/** Autentica contra datamaq-telemetry y valida la respuesta del contrato. */
export async function login(credenciales: LoginRequest): Promise<LoginResponse> {
  const payload = LoginRequestSchema.parse(credenciales)
  const { data } = await httpClient.post('/api/v1/auth/login', payload)
  return LoginResponseSchema.parse(data)
}

/** Cierra la sesión en el backend (borra la cookie HttpOnly). No valida el cuerpo de respuesta. */
export async function logout(): Promise<void> {
  await httpClient.post('/api/v1/auth/logout')
}

/** Solicita una sesión de invitado sin credenciales (D-04) y valida el contrato. */
export async function entrarComoInvitado(): Promise<LoginResponse> {
  const { data } = await httpClient.post('/api/v1/auth/guest')
  return LoginResponseSchema.parse(data)
}

/** Recupera usuario y rol del token actual (`GET /api/v1/auth/me`, D-01) y valida el contrato. */
export async function obtenerUsuarioActual(): Promise<MeResponse> {
  const { data } = await httpClient.get('/api/v1/auth/me')
  return MeResponseSchema.parse(data)
}

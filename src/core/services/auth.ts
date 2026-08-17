import { httpClient } from '@/core/http/client'
import { LoginRequestSchema, LoginResponseSchema } from '@/core/schemas/auth'
import type { LoginRequest, LoginResponse } from '@/core/types/auth'

/** Autentica contra datamaq-telemetry y valida la respuesta del contrato. */
export async function login(credenciales: LoginRequest): Promise<LoginResponse> {
  const payload = LoginRequestSchema.parse(credenciales)
  const { data } = await httpClient.post('/api/auth/login', payload)
  return LoginResponseSchema.parse(data)
}

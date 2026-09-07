import { httpClient } from '@/core/http/client'
import {
  Activar2FARequestSchema,
  Desactivar2FARequestSchema,
  LoginRequestSchema,
  LoginResponseSchema,
  MeResponseSchema,
  Operacion2FAResponseSchema,
  RestablecerContrasenaRequestSchema,
  Setup2FAResponseSchema,
  SolicitarRecuperacionRequestSchema,
  Verificar2FARequestSchema,
} from '@/core/schemas/auth'
import type {
  Activar2FARequest,
  Desactivar2FARequest,
  LoginRequest,
  LoginResponse,
  MeResponse,
  Operacion2FAResponse,
  RestablecerContrasenaRequest,
  Setup2FAResponse,
  SolicitarRecuperacionRequest,
  Verificar2FARequest,
} from '@/core/types/auth'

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

/** Verifica el código 2FA (TOTP o de respaldo) ante un login con segundo factor pendiente. */
export async function verificar2FA(payload: Verificar2FARequest): Promise<LoginResponse> {
  const validado = Verificar2FARequestSchema.parse(payload)
  const { data } = await httpClient.post('/api/v1/auth/2fa/verificar', validado)
  return LoginResponseSchema.parse(data)
}

/** Genera la clave secreta, URI otpauth y código QR SVG para enrolar 2FA. */
export async function setup2FA(): Promise<Setup2FAResponse> {
  const { data } = await httpClient.post('/api/v1/auth/2fa/setup')
  return Setup2FAResponseSchema.parse(data)
}

/** Activa 2FA verificando el primer código de prueba con los códigos de respaldo. */
export async function activar2FA(payload: Activar2FARequest): Promise<Operacion2FAResponse> {
  const validado = Activar2FARequestSchema.parse(payload)
  const { data } = await httpClient.post('/api/v1/auth/2fa/activar', validado)
  return Operacion2FAResponseSchema.parse(data)
}

/** Desactiva 2FA previa validación de contraseña y código actual. */
export async function desactivar2FA(payload: Desactivar2FARequest): Promise<Operacion2FAResponse> {
  const validado = Desactivar2FARequestSchema.parse(payload)
  const { data } = await httpClient.post('/api/v1/auth/2fa/desactivar', validado)
  return Operacion2FAResponseSchema.parse(data)
}

/** Envía el correo para restablecer contraseña. */
export async function solicitarRecuperacionContrasena(
  payload: SolicitarRecuperacionRequest,
): Promise<Operacion2FAResponse> {
  const validado = SolicitarRecuperacionRequestSchema.parse(payload)
  const { data } = await httpClient.post('/api/v1/auth/recuperar-contrasena', validado)
  return Operacion2FAResponseSchema.parse(data)
}

/** Aplica la nueva contraseña mediante el token de recuperación recibido por email. */
export async function restablecerContrasena(
  payload: RestablecerContrasenaRequest,
): Promise<Operacion2FAResponse> {
  const validado = RestablecerContrasenaRequestSchema.parse(payload)
  const { data } = await httpClient.post('/api/v1/auth/restablecer-contrasena', validado)
  return Operacion2FAResponseSchema.parse(data)
}

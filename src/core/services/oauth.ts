import { httpClient } from '@/core/http/client'
import {
  IntegracionesUsuarioResponseSchema,
  OAuthConsentInfoResponseSchema,
  OAuthConsentRequestSchema,
  OAuthConsentResponseSchema,
  RevocarIntegracionResponseSchema,
} from '@/core/schemas/oauth'
import type {
  IntegracionUsuario,
  OAuthConsentInfoResponse,
  OAuthConsentRequest,
  OAuthConsentResponse,
  RevocarIntegracionResponse,
} from '@/core/types/oauth'

/**
 * Obtiene la información institucional del cliente OAuth y el detalle de permisos (RFC 8414 / Bloque 2).
 */
export async function obtenerConsentInfo(
  clientId: string,
  scope = 'read:telemetria',
): Promise<OAuthConsentInfoResponse> {
  const { data } = await httpClient.get('/api/v1/oauth/consent-info', {
    params: {
      client_id: clientId,
      scope,
    },
  })
  return OAuthConsentInfoResponseSchema.parse(data)
}

/**
 * Procesa el consentimiento del usuario (aprobación o cancelación) devolviendo la URL de retorno con código PKCE o error.
 */
export async function procesarConsentimiento(
  payload: OAuthConsentRequest,
): Promise<OAuthConsentResponse> {
  const validado = OAuthConsentRequestSchema.parse(payload)
  const { data } = await httpClient.post('/api/v1/oauth/consent', validado)
  return OAuthConsentResponseSchema.parse(data)
}

/**
 * Lista las aplicaciones externas e integraciones autorizadas para el usuario actual.
 */
export async function listarIntegracionesUsuario(): Promise<IntegracionUsuario[]> {
  const { data } = await httpClient.get('/api/v1/usuarios/integraciones')
  return IntegracionesUsuarioResponseSchema.parse(data)
}

/**
 * Revoca el acceso de una integración específica del usuario actual (ISO 27001).
 */
export async function revocarIntegracionUsuario(
  clientId: string,
): Promise<RevocarIntegracionResponse> {
  const { data } = await httpClient.delete(
    `/api/v1/usuarios/integraciones/${encodeURIComponent(clientId)}`,
  )
  return RevocarIntegracionResponseSchema.parse(data)
}
